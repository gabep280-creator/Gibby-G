import { Component, type ReactNode } from "react";
import { saveFile } from "../claude";
import { today } from "../engine/dates";
import { toShards } from "../engine/shards";
import { getBudget } from "../store";

/** If a screen breaks, say so and keep the budget within reach. */
export class Oops extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="page" role="alert">
        <h1>Something went wrong</h1>
        <p>This screen couldn’t be shown. You can save a copy of your budget before you try again.</p>
        <div className="row">
          <button type="button" className="primary" onClick={() => { location.hash = "home"; this.setState({ broken: false }); }}>Go to Home</button>
          <button type="button" onClick={() => void saveFile(`headroom-backup-${today()}.json`, JSON.stringify(toShards(getBudget())))}>Save a backup</button>
        </div>
      </div>
    );
  }
}
