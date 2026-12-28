import type { Client } from '../lite.config';
import { MARKS } from '../marks';

export default function Mark({ client, plain = false }: { client: Pick<Client, 'mark' | 'img'>; plain?: boolean }) {
  const m = client.mark ? MARKS[client.mark] : null;
  if (m) return <svg className="mark" viewBox="0 0 24 24" aria-hidden="true"><path d={m.path} fill={plain ? 'currentColor' : m.color} /></svg>;
  return <img className="mark" src={`${import.meta.env.BASE_URL}${client.img}`} alt="" />;
}
