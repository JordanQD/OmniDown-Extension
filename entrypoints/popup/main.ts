import { createApp } from 'vue';
import { registerWinUIComponents } from 'winuionweb';
import '@/assets/styles/globals.css';
import 'winuionweb/style.css';
import '@/assets/styles/winuionweb.css';
import { storage } from '#imports';
import { bootstrapStoredTheme } from '@/shared/theme';
import App from './App.vue';

await bootstrapStoredTheme(storage);
const app = createApp(App);
registerWinUIComponents(app);
app.mount('#app');
