import { render } from 'preact';

function App() {
  return <h1>Lotería Mágica</h1>;
}

const raiz = document.getElementById('app');
if (raiz) render(<App />, raiz);
