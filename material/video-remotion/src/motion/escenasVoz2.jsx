// Graficos de la segunda intervencion. Area libre: x 60 a 1180 (la avatar va a la derecha).
import React from 'react';
import {C, Caja, Entra, Escena, Icono, Lienzo, Rotulo, Trazo, rampa, useT} from './ui';

const Pregunta1 = () => (
  <Escena de={63.6} a={67.7}>
    <Entra en={64.1} x={470} y={130} desde="escala" estilo={{fontSize: 300, fontWeight: 900, color: C.ambar, lineHeight: 1}}>?</Entra>
    <Entra en={64.6} x={80} y={490} w={1080} estilo={{textAlign: 'center', fontSize: 74, fontWeight: 900, lineHeight: 1.2}}>
      ¿Qué situación nos llevó a plantear esta investigación?
    </Entra>
  </Escena>
);

const Contexto = () => (
  <Escena de={67.7} a={74.9}>
    <Entra en={67.9} x={110} y={120}><Rotulo color={C.coral}>El problema</Rotulo></Entra>
    <Entra en={68.6} x={110} y={230} w={500} h={330} desde="izquierda">
      <Caja color={C.turquesa}><Icono n="persona" tam={140} color={C.turquesa} en={68.6} /><div style={{fontSize: 40, fontWeight: 800}}>Estudiantes de segundo grado</div></Caja>
    </Entra>
    <Entra en={70.3} x={650} y={230} w={500} h={330} desde="derecha">
      <Caja color={C.ambar}><Icono n="birrete" tam={140} color={C.ambar} en={70.3} /><div style={{fontSize: 40, fontWeight: 800}}>I. E. Guacacallo</div></Caja>
    </Entra>
    <Entra en={72.5} x={110} y={640} w={1040} h={300}>
      <Caja color={C.coral}>
        <Icono n="lupa" color={C.coral} en={72.5} />
        <div style={{fontSize: 56, fontWeight: 900, lineHeight: 1.2}}>Dificultades en la comprensión lectora</div>
      </Caja>
    </Entra>
  </Escena>
);

const Dificultades = () => (
  <Escena de={74.9} a={84.4}>
    <Entra en={75} x={110} y={120}><Rotulo color={C.coral}>Especialmente al…</Rotulo></Entra>
    {[
      [76, 'lupa', 'Interpretar información que no aparece explícitamente', C.coral],
      [79.9, 'enlace', 'Relacionar ideas', C.violeta],
      [81.2, 'idea', 'Realizar inferencias', C.ambar],
      [82.5, 'meta', 'Construir conclusiones', C.turquesa],
    ].map(([en, icono, texto, color], i) => (
      <Entra key={texto} en={en} x={110 + (i % 2) * 540} y={220 + Math.floor(i / 2) * 390} w={500} h={355} desde="escala">
        <Caja color={color}><Icono n={icono} tam={140} color={color} en={en} /><div style={{fontSize: 38, fontWeight: 800, lineHeight: 1.2}}>{texto}</div></Caja>
      </Entra>
    ))}
  </Escena>
);

// iceberg: lo literal se ve, lo inferencial esta bajo la superficie
const Iceberg = () => {
  const {t} = useT();
  const ola = Math.sin(t * 2) * 8;
  return (
    <Escena de={84.4} a={94.4}>
      <Entra en={84.5} x={110} y={90}><Rotulo color={C.azul}>Dos niveles de lectura</Rotulo></Entra>
      <Entra en={84.7} x={0} y={0}>
        <svg width="1200" height="1080">
          <path d="M330 420L420 230L465 285L505 200L630 420Z" fill="#e8f6ff" />
          <path d="M330 420H630L760 640L640 930L450 985L250 850L215 620Z" fill="#4ba3ff" opacity="0.45" />
          <path d={`M60 ${420 + ola}Q210 ${395 - ola} 360 ${420 + ola}T660 ${420 + ola}T960 ${420 + ola}T1200 ${420 + ola}`} stroke="#8fd0ff" strokeWidth="8" fill="none" />
        </svg>
      </Entra>
      <Entra en={85.9} x={700} y={175} w={460} h={200} desde="derecha">
        <Caja color={C.turquesa}>
          <div style={{fontSize: 40, fontWeight: 900, color: C.turquesa}}>Literal</div>
          <div style={{fontSize: 30}}>Reconocen información directa de la lectura</div>
        </Caja>
      </Entra>
      <Entra en={88.3} x={620} y={500} w={540} h={160} desde="derecha">
        <Caja color={C.coral}>
          <div style={{fontSize: 40, fontWeight: 900, color: C.coral}}>Inferencial</div>
          <div style={{fontSize: 30}}>Presentan mayores dificultades</div>
        </Caja>
      </Entra>
      {[[90.6, 'Interpretar'], [91.6, 'Deducir'], [92.4, 'Construir significados']].map(([en, texto], i) => (
        <Entra key={texto} en={en} x={710} y={700 + i * 100} w={450} h={82} desde="derecha" estilo={{background: C.panel, borderRadius: 41, fontSize: 34, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          {texto}
        </Entra>
      ))}
    </Escena>
  );
};

const Poblacion = () => {
  const {t} = useT();
  const cuenta = Math.round(rampa(t, 97.2, 99.4) * 15);
  return (
    <Escena de={94.4} a={101.8}>
      <Entra en={94.6} x={110} y={120}><Rotulo>Población participante</Rotulo></Entra>
      <Entra en={97.1} x={110} y={200} w={1050} estilo={{display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 36}}>
        <span style={{fontSize: 250, fontWeight: 900, color: C.ambar, lineHeight: 1.05}}>{cuenta}</span>
        <span style={{fontSize: 70, fontWeight: 800}}>estudiantes</span>
      </Entra>
      {Array.from({length: 15}, (_, i) => (
        <Entra key={i} en={97.2 + i * 0.14} x={190 + (i % 5) * 195} y={520 + Math.floor(i / 5) * 150} desde="escala">
          <Icono n="persona" tam={120} color={[C.turquesa, C.ambar, C.coral, C.violeta, C.azul][i % 5]} />
        </Entra>
      ))}
    </Escena>
  );
};

const PreguntaCentral = () => {
  const {t} = useT();
  const marca = (en, color, texto) => (
    <span style={{backgroundImage: `linear-gradient(${color}55, ${color}55)`, backgroundRepeat: 'no-repeat', backgroundSize: `${rampa(t, en, en + 0.6) * 100}% 100%`}}>{texto}</span>
  );
  return (
    <Escena de={101.8} a={116.2}>
      <Entra en={101.9} x={110} y={90}><Rotulo color={C.ambar}>La pregunta fundamental</Rotulo></Entra>
      <Entra en={102.3} x={90} y={170} w={1090} h={800}>
        <Caja color={C.ambar} estilo={{padding: 56}}>
          <div style={{fontSize: 57, fontWeight: 800, lineHeight: 1.42}}>
            ¿Cómo fortalecer la {marca(103.7, C.turquesa, 'comprensión lectora')} {marca(104.8, C.ambar, 'literal e inferencial')} a través del aprendizaje basado en {marca(107.9, C.violeta, 'secuencias didácticas transmedia')} y la {marca(109.9, C.coral, 'literatura infantil')} en estudiantes del {marca(111.6, C.azul, 'grado segundo')} de la Institución Educativa Guacacallo de Pitalito, Huila?
          </div>
        </Caja>
      </Entra>
    </Escena>
  );
};

const Cierre2 = () => (
  <Escena de={116.2} a={128.9}>
    <Entra en={116.4} x={110} y={90}><Rotulo>A partir de esta pregunta</Rotulo></Entra>
    <Entra en={118.2} x={110} y={170} w={1060} estilo={{fontSize: 62, fontWeight: 900, lineHeight: 1.18}}>Una propuesta pedagógica que acerque a los niños a la lectura de una manera diferente</Entra>
    <Lienzo>
      <Trazo d="M140 640C360 560 500 740 700 660S1000 560 1140 640" en={119.9} dura={4} color={C.gris} grosor={6} />
    </Lienzo>
    {[
      [120.6, 'libro', 'Acercar a la lectura', C.turquesa],
      [124.2, 'lupa', 'Comprensión', C.azul],
      [125.3, 'idea', 'Interpretación', C.violeta],
      [126.5, 'estrella', 'Nuevos significados', C.ambar],
    ].map(([en, icono, texto, color], i) => (
      <Entra key={texto} en={en} x={105 + i * 272} y={i % 2 ? 640 : 520} w={250} h={320} desde="escala">
        <Caja color={color}><Icono n={icono} tam={110} color={color} en={en} /><div style={{fontSize: 31, fontWeight: 800, lineHeight: 1.2}}>{texto}</div></Caja>
      </Entra>
    ))}
  </Escena>
);

const Final = () => (
  <Escena de={128.9} a={140}>
    <Entra en={129} x={480} y={130} desde="escala"><Icono n="birrete" tam={220} color={C.ambar} en={129} /></Entra>
    <Entra en={129.2} x={80} y={390} w={1040} estilo={{textAlign: 'center', fontSize: 130, fontWeight: 900}}>¡Gracias!</Entra>
    <Entra en={129.6} x={110} y={610} w={980} estilo={{textAlign: 'center', fontSize: 40, lineHeight: 1.4, color: C.gris}}>
      Comprensión lectora literal e inferencial<br />I. E. M. Guacacallo · Pitalito, Huila
    </Entra>
  </Escena>
);

export const EscenasVoz2 = () => (
  <>
    <Pregunta1 />
    <Contexto />
    <Dificultades />
    <Iceberg />
    <Poblacion />
    <PreguntaCentral />
    <Cierre2 />
    <Final />
  </>
);
