import { renderToString } from 'react-dom/server';
import { Atendimento } from '../pages/Atendimento';
import { Consultar } from '../pages/Consultar';
import { Contato } from '../pages/Contato';
import { Orcamento } from '../pages/Orcamento';

const pages = {
  contato: <Contato />,
  orcamento: <Orcamento />,
  consultar: <Consultar />,
  atendimento: <Atendimento />,
};

export const pageNames = Object.keys(pages) as (keyof typeof pages)[];
export const render = (name: keyof typeof pages) => renderToString(pages[name]);
