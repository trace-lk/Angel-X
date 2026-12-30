export const LegalPage = ({ title, children }) => (<div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
    <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
    <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">{children}</div>
  </div>);
export const PrivacyPolicy = () => (<LegalPage title="Privacy Policy">
    <p>
      TRACE Angel X, an initiative of TRACE Sri Lanka, collects information you provide during registration —
      including startup and Angel profile details, documents, and communications — solely to operate the Angel X
      program.
    </p>
    <p>
      Contact details and sensitive investment information are never shared between members automatically. TRACE
      reviews and approves any introduction request before contact information is exchanged, and profile visibility
      is governed by your role and account approval status.
    </p>
    <p>For questions about how your data is handled, please contact TRACE Angel X through the Inquiries page.</p>
  </LegalPage>);
export const TermsOfUse = () => (<LegalPage title="Terms">
    <p>
      Access to the TRACE Angel X platform is granted at TRACE's discretion following review of your registration.
      TRACE may approve, reject, or suspend accounts to maintain a trusted investment ecosystem.
    </p>
    <p>
      Members agree to use the platform only for legitimate startup and investment activity related to TRACE Angel
      X cohorts, and to keep their profile information accurate and up to date.
    </p>
  </LegalPage>);
