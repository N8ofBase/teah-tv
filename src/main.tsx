import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import outputs from '../amplify_outputs.json';
import App from './App';
import { PoweredBy } from './components/PoweredBy';
import './index.css';

Amplify.configure(outputs);


const components = {
  Header() {
    return (
      <div className="auth-brand">
        <img src="/teah-tv-logo.png" alt="Teah TV" className="auth-logo" />
        <p>Our family movie vault</p>
      </div>
    );
  },
  Footer() {
    return <PoweredBy />;
  },
};

const formFields = {
  signUp: {
    email: { label: 'Email (must be on the guest list)', order: 1 },
  },
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Authenticator components={components} formFields={formFields}>
      {({ signOut, user }) => <App signOut={signOut} userEmail={user?.signInDetails?.loginId} />}
    </Authenticator>
  </StrictMode>,
);
