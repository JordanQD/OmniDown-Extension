using System.Buffers.Binary;
using System.Text.Json;
using Windows.System.UserProfile;
using Windows.UI.ViewManagement;

const int MaxRequestBytes = 4096;
using Stream input = Console.OpenStandardInput();
using Stream output = Console.OpenStandardOutput();

Span<byte> header = stackalloc byte[sizeof(int)];
object response;
try
{
    input.ReadExactly(header);
    int length = BinaryPrimitives.ReadInt32LittleEndian(header);
    if (length is < 1 or > MaxRequestBytes)
    {
        throw new InvalidDataException("Invalid native message size.");
    }

    byte[] payload = new byte[length];
    input.ReadExactly(payload);
    using JsonDocument request = JsonDocument.Parse(payload);
    response = request.RootElement.ValueKind == JsonValueKind.Object &&
        request.RootElement.TryGetProperty("action", out JsonElement action) &&
        action.ValueKind == JsonValueKind.String &&
        action.GetString() == "read_preferences"
        ? ReadWindowsPreferences()
        : new { error = "invalid_request" };
}
catch (Exception error) when (error is InvalidDataException or EndOfStreamException or JsonException)
{
    response = new { error = "invalid_request" };
}

byte[] reply = JsonSerializer.SerializeToUtf8Bytes(response);
BinaryPrimitives.WriteInt32LittleEndian(header, reply.Length);
output.Write(header);
output.Write(reply);

static object ReadWindowsPreferences()
{
    UISettings settings = new();
    var foreground = settings.GetColorValue(UIColorType.Foreground);
    var accent = settings.GetColorValue(UIColorType.Accent);
    // A light Windows foreground indicates dark mode.
    bool dark = (5 * foreground.G + 2 * foreground.R + foreground.B) > (8 * 128);
    return new
    {
        product = "omnidown",
        theme = dark ? "dark" : "light",
        accent = $"#{accent.R:X2}{accent.G:X2}{accent.B:X2}",
        languages = GlobalizationPreferences.Languages,
    };
}
