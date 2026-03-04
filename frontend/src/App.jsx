import { useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "/vite.svg";
import "./App.css";

function App() {
  // Local component state used by the Vite starter counter example
  const [count, setCount] = useState(0);

  return (
    <>
      <div>
        {/* External links open in a new tab; images are imported so Vite can bundle them */}
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>

      {/* Static heading from the starter template */}
      <h1>Vite + React</h1>

      <div className="card">
        {/* Functional state update ensures always increment from the latest value */}
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>

        {/* This text is part of the starter scaffold guidance */}
        <p>
          Edit <code>src/App.jsx</code> and save to test HMR
        </p>
      </div>

      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>
  );
}

export default App;