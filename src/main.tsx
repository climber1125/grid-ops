import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { initYard } from './field/yardStore';
import { Gate } from './access/Gate';
import { CrewVoice } from './ui/CrewVoice';

// Crew phones (/field, /t/<device>) load only the small field app, not the console.
const isField = /^\/(field|t)(\/|$)/.test(window.location.pathname);
// Instructor page: class passwords and trial codes.
const isAccess = /^\/access\/?$/.test(window.location.pathname);
const isPreview = /^\/preview\/?$/.test(window.location.pathname);
const isLearn = /^\/learn\/?$/.test(window.location.pathname);
// The guided tour stays public; it runs the sim on its own.
const isTour = /^\/tour\/?$/.test(window.location.pathname);
const FieldApp = lazy(() => import('./field/FieldApp'));
const ConsoleApp = lazy(() => import('./ui/App'));
const AdminApp = lazy(() => import('./access/AdminApp'));
const Preview = lazy(() => import('./ui/Preview'));
const Learn = lazy(() => import('./learn/Learn'));

// The edited Texas yard has to be in place before the network is built.
initYard().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Suspense fallback={null}>{isField ? <FieldApp /> : isAccess ? <AdminApp /> : isPreview ? <Preview /> : isLearn ? <Gate><Learn /></Gate> : isTour ? <ConsoleApp /> : <Gate><ConsoleApp /><CrewVoice /></Gate>}</Suspense>
    </React.StrictMode>,
  );
});
