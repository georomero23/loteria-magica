import { render } from 'preact';
import { App } from './ui/App.tsx';
import './ui/estilos.css';

const raiz = document.getElementById('app');
if (raiz) render(<App />, raiz);
