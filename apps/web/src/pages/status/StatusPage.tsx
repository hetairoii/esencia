import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL, getHealth, getReady, type ReadyResponse } from '../../api/client';
import { Brand, Icon } from '../../components/ui';

type Status = 'loading' | 'ok' | 'down';
export function StatusPage() {
  const [status, setStatus] = useState<Status>('loading');
  const [ready, setReady] = useState<ReadyResponse | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { setStatus('loading'); setError(''); void getHealth().then(() => setStatus('ok')).catch((e: unknown) => { setStatus('down'); setError(e instanceof Error ? e.message : 'No se pudo conectar.'); }); void getReady().then(setReady).catch(() => setReady(null)); }, []);
  useEffect(() => {
    let active = true;
    void getHealth()
      .then(() => {
        if (active) setStatus('ok');
      })
      .catch((e: unknown) => {
        if (active) {
          setStatus('down');
          setError(e instanceof Error ? e.message : 'No se pudo conectar.');
        }
      });
    void getReady()
      .then(data => {
        if (active) setReady(data);
      })
      .catch(() => {
        if (active) setReady(null);
      });
    return () => {
      active = false;
    };
  }, []);
  return <div className="status-page min-h-[100vh] bg-[color:#f8f6f2]">
    <nav className="status-nav site-container mx-auto h-[93px] flex items-center justify-between">
      <Brand />
      <Link to="/" className="text-link">
        <Icon name="arrow-left" size={17} /> Volver al inicio</Link>
    </nav>
    <div className="status-hero max-w-[740px] m-[95px_auto_45px] text-center p-[0_20px]">
      <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
        <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> DIAGNÓSTICO DE INFRAESTRUCTURA</span>
      <h1>El pulso de <em>Esencia.</em>
      </h1>
      <p>Vista técnica conservada para demostrar la comunicación frontend → API → PostgreSQL / Redis, tal como exige la revisión cloud.</p>
    </div>
    <section className="status-grid m-[0_auto] grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[15px]">
      <article>
        <div className="health-icon h-[52px] w-[52px] grid place-items-center bg-[color:#f6e8e2] rounded-[13px] text-[color:#ba785c] mb-[25px]">
          <Icon name="globe" size={28} />
        </div>
        <span className="health-label text-[9px] tracking-[.14em] text-[color:#b09092] font-[800]">BACKEND / API</span>
        <h2>Servidor Express</h2>
        <span className={`health-state health-${status}`}>
          <i />{status === 'ok' ? 'En línea' : status === 'loading' ? 'Comprobando…' : 'Sin respuesta'}</span>
      </article>
      <article>
        <div className="health-icon h-[52px] w-[52px] grid place-items-center bg-[color:#f6e8e2] rounded-[13px] text-[color:#ba785c] mb-[25px]">
          <Icon name="shield" size={28} />
        </div>
        <span className="health-label text-[9px] tracking-[.14em] text-[color:#b09092] font-[800]">PERSISTENCIA</span>
        <h2>PostgreSQL</h2>
        <span className={`health-state health-${ready?.dependencies.database === 'ok' ? 'ok' : 'down'}`}>
          <i />{ready ? ready.dependencies.database === 'ok' ? 'Conectada' : 'No disponible' : 'Sin confirmar'}</span>
      </article>
      <article>
        <div className="health-icon h-[52px] w-[52px] grid place-items-center bg-[color:#f6e8e2] rounded-[13px] text-[color:#ba785c] mb-[25px]">
          <Icon name="lightning" size={28} />
        </div>
        <span className="health-label text-[9px] tracking-[.14em] text-[color:#b09092] font-[800]">CACHÉ</span>
        <h2>Redis</h2>
        <span className={`health-state health-${ready?.dependencies.redis === 'ok' ? 'ok' : 'down'}`}>
          <i />{ready ? ready.dependencies.redis === 'ok' ? 'Conectada' : 'No disponible' : 'Sin confirmar'}</span>
      </article>
    </section>
    <div className="status-details flex items-center justify-between gap-[12px] m-[25px_auto]">
      <code>{API_URL ? `${API_URL}/api/v1/health` : '/api/v1/health'}</code>
      <button className="button button-dark rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:var(--ink)] text-[color:white]" type="button" onClick={load}>
        <Icon name="refresh" size={17} /> Volver a comprobar</button>
    </div>{error && <p className="status-error text-[color:#b45353] text-center">{error}</p>}<p className="status-footnote text-center text-[12px] text-[color:#978b91] mt-[35px] p-[0_20px]">Esta página consulta los endpoints reales de estado de la API y de sus dependencias. La integración de las funciones del producto se valida por separado de este diagnóstico.</p>
  </div>;
}
