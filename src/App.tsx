import { Editor } from './components/Editor';
import { ErrorBoundary } from './components/ErrorBoundary';
import './App.css';

function App() {
  return (
    <div className="app">
      {/* Le titre de l'appli est dans la barre du haut de l'éditeur (TopBar) */}
      <main>
        <ErrorBoundary>
          <Editor />
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
