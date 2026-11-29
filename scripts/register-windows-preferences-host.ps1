[CmdletBinding()]
param(
    [string] $ExecutablePath = (Join-Path $PSScriptRoot '../native/WindowsSystemPreferencesHost/bin/Release/net8.0-windows10.0.19041.0/win-x64/publish/WindowsSystemPreferencesHost.exe'),
    [switch] $PrepareOnly
)

$ErrorActionPreference = 'Stop'

$identity = Get-Content -LiteralPath (Join-Path $PSScriptRoot '../browser-identity.json') -Raw | ConvertFrom-Json
$executable = Get-Item -LiteralPath $ExecutablePath
$hostName = $identity.systemUiHost
$manifest = @{
    name = $hostName
    description = 'Reads Windows display preferences for OmniDown Connect'
    path = $executable.FullName
    type = 'stdio'
}

$chromiumManifest = $manifest + @{
    allowed_origins = @($identity.chromiumId, $identity.stores.chromeId, $identity.stores.edgeId) |
        ForEach-Object { "chrome-extension://$_/" }
}
$firefoxManifest = $manifest + @{ allowed_extensions = @($identity.firefoxId) }
$chromiumPath = Join-Path $executable.DirectoryName "$hostName.chromium.json"
$firefoxPath = Join-Path $executable.DirectoryName "$hostName.firefox.json"
$chromiumManifest | ConvertTo-Json | Set-Content -LiteralPath $chromiumPath -Encoding utf8NoBOM
$firefoxManifest | ConvertTo-Json | Set-Content -LiteralPath $firefoxPath -Encoding utf8NoBOM

if ($PrepareOnly) {
    Get-Item -LiteralPath $chromiumPath, $firefoxPath
    return
}

$registrations = @{
    'Google\Chrome' = $chromiumPath
    'Microsoft\Edge' = $chromiumPath
    'Mozilla' = $firefoxPath
}
foreach ($browserPath in $registrations.Keys) {
    $keyPath = "Software\$browserPath\NativeMessagingHosts\$hostName"
    $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($keyPath)
    try {
        $key.SetValue('', $registrations[$browserPath], [Microsoft.Win32.RegistryValueKind]::String)
        Write-Output "Registered HKCU\$keyPath"
    } finally {
        $key.Dispose()
    }
}
