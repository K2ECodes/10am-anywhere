export default function EngineLogin({ searchParams }: { searchParams: { wrong?: string } }) {
  return (
    <form className="eng-login" method="post" action="/api/engine/login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.png?v=2" alt="10am" className="eng-login-logo" />
      <h1>The 10am Engine</h1>
      <p>Enter the team password to open your workspace.</p>
      <input type="password" name="password" placeholder="Team password" autoFocus required />
      {searchParams.wrong ? <p className="eng-login-wrong">That password didn&apos;t match.</p> : null}
      <button className="eng-btn eng-btn-block" type="submit">Open the engine</button>
    </form>
  );
}
