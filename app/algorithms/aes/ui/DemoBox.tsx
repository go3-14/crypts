// The demo box beside the attack (D-15): the toy 4-round cut next to full AES. Every value here is a
// fixed statement from the UI spec. No measured work figure and no literature work figure is typed in
// (D-31). The demo's own time is measured in the runner and is not repeated here.
import "./attacks.css";

export function DemoBox() {
  return (
    <aside className="demo-box" aria-labelledby="demo-box-heading">
      <div className="demo-box__head">
        <h3 id="demo-box-heading" className="demo-box__heading">
          Demo versus real AES
        </h3>
        <span className="demo-box__tag">Toy parameters</span>
      </div>
      <table className="demo-box__table">
        <thead>
          <tr>
            <th scope="col">Measure</th>
            <th scope="col">This demo</th>
            <th scope="col">Full AES-128</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Rounds</th>
            <td data-label="This demo">4</td>
            <td data-label="Full AES-128">
              10 (12 for AES-192, 14 for AES-256)
            </td>
          </tr>
          <tr>
            <th scope="row">Chosen plaintexts</th>
            <td data-label="This demo">513</td>
            <td data-label="Full AES-128">
              Not applicable: no practical attack on full AES needs them
            </td>
          </tr>
          <tr>
            <th scope="row">Work</th>
            <td data-label="This demo">
              Measured in this browser, in ms, after each run
            </td>
            <td data-label="Full AES-128">Not applicable</td>
          </tr>
          <tr>
            <th scope="row">Result</th>
            <td data-label="This demo">Recovers the key of the 4-round cut</td>
            <td data-label="Full AES-128">No practical attack known</td>
          </tr>
          <tr>
            <th scope="row">Status</th>
            <td data-label="This demo">Toy parameters only</td>
            <td data-label="Full AES-128">
              No practical attack known, as of 2026-12-23
            </td>
          </tr>
        </tbody>
      </table>
      <p className="demo-box__footer">
        Full AES is not broken. This demo attacks a cut of the cipher to 4
        rounds. Its result does not carry over to 10 rounds.
      </p>
    </aside>
  );
}
