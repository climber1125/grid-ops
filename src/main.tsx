import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { initYard } from './field/yardStore';

// Crew phones (/field, /t/<device>) load only the small field app, not the console.
const isField = /^\/(field|t)(\/|$)/.test(window.location.pathname);
// Owner page for trial access codes.
const isAccess = /^\/access\/?$/.test(window.location.pathname);
const isPreview = /^\/preview\/?$/.test(window.location.pathname);
const isLearn = /^\/learn\/?$/.test(window.location.pathname);
const FieldApp = lazy(() => import('./field/FieldApp'));
const ConsoleApp = lazy(() => import('./ui/App'));
const AdminApp = lazy(() => import('./access/AdminApp'));
const Preview = lazy(() => import('./ui/Preview'));
const Learn = lazy(() => import('./learn/Learn'));

// The edited Texas yard has to be in place before the network is built.
initYard().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Suspense fallback={null}>{isField ? <FieldApp /> : isAccess ? <AdminApp /> : isPreview ? <Preview /> : isLearn ? <Learn /> : <ConsoleApp />}</Suspense>
    </React.StrictMode>,
  );
});
