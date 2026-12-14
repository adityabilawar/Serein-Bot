export default function PracticeApplyPage() {
  return (
    <main className="shell">
      <section className="card stack">
        <h1>Practice application</h1>
        <p className="muted">Local form for the background applier. This is not an employer site.</p>
        <form className="stack" method="post" action="/practice/apply/done">
          <label>Legal name<input name="legalName" /></label>
          <label>Email<input name="email" /></label>
          <label>Phone<input name="phone" /></label>
          <label>School<input name="school" /></label>
          <label>Graduation date<input name="graduationDate" /></label>
          <label>LinkedIn<input name="linkedin" /></label>
          <label>Work authorization<input name="workAuth" /></label>
          <label>Start date<input name="startDate" /></label>
          <label>How did you hear about us<input name="heardAbout" /></label>
          <label>E-signature<input name="signature" /></label>
          <button className="btn" type="submit">Submit practice application</button>
        </form>
      </section>
    </main>
  );
}
