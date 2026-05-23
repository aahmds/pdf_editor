import { Editor } from './components/Editor';
import { ErrorBoundary } from './components/ErrorBoundary';
import './App.css';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>PDF Editor</h1>
      </header>
      <main>
        <ErrorBoundary>
          <Editor />
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
