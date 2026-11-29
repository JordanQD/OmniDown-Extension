import { createApp } from 'vue';
import { registerWinUIComponents } from 'winuionweb';
import { storage } from '#imports';
import '@/assets/styles/globals.css';
import 'winuionweb/style.css';
import '@/assets/styles/winuionweb.css';
import { bootstrapStoredTheme } from '@/shared/theme';
import App from './App.vue';

const prefs = await bootstrapStoredTheme(storage);
const app = createApp(App, { prefs });
registerWinUIComponents(app);
app.mount('#app');
