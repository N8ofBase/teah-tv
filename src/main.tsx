import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import outputs from '../amplify_outputs.json';
import App from './App';
import './index.css';

Amplify.configure(outputs);


const components = {
  Header() {
    return (
      <div className="auth-brand">
        <span className="logo-mark">▶</span> Teah TV
        <p>Our family movie vault</p>
      </div>
    );
  },
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Authenticator hideSignUp components={components}>
      {({ signOut, user }) => <App signOut={signOut} userEmail={user?.signInDetails?.loginId} />}
    </Authenticator>
  </StrictMode>,
);
