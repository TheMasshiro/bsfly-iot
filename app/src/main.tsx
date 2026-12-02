import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ClerkProvider } from '@clerk/clerk-react'
import { dark } from '@clerk/themes'
import { applyTheme } from './theme/theme'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const isDark = applyTheme() === 'dark'

const clerkAppearance = {
    baseTheme: isDark ? dark : undefined,
    variables: {
        colorPrimary: isDark ? '#e3e7e9' : '#15191c',
        colorBackground: isDark ? '#181c20' : '#ffffff',
        colorText: isDark ? '#e3e7e9' : '#15191c',
        colorTextSecondary: isDark ? '#a3acb3' : '#49535a',
        colorDanger: isDark ? '#ff5d45' : '#c4321d',
        fontFamily: '"Archivo Variable", system-ui, sans-serif',
        borderRadius: '0px',
    },
    elements: {
        card: { boxShadow: 'none', border: isDark ? '1px solid #4a535b' : '1px solid #15191c' },
    },
}

const container = document.getElementById('root');
const root = createRoot(container!);
const boot = import.meta.env.MODE === 'demo' ? import('./demo/install') : Promise.resolve();
boot.then(() => root.render(
    <React.StrictMode>
        <ClerkProvider publishableKey={PUBLISHABLE_KEY} appearance={clerkAppearance}>
            <App />
        </ClerkProvider>
    </React.StrictMode>
));
