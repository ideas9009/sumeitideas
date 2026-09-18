import React from 'react';
import { createRoot } from 'react-dom/client';
import InvestmentsApp from './InvestmentsApp';

createRoot(document.getElementById('root')).render(<React.StrictMode><InvestmentsApp/></React.StrictMode>);
