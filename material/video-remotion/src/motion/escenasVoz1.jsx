// Graficos de la primera intervencion. Area libre: x 700 a 1860 (el avatar va a la izquierda).
import React from 'react';
import {C, Caja, Entra, Escena, Icono, Lienzo, Rotulo, Trazo, rampa, useT} from './ui';

const Resalta = ({en, color, children}) => {
  const {t} = useT();
  return (
    <span style={{backgroundImage: `linear-gradient(${color}, ${color})`, backgroundRepeat: 'no-repeat', backgroundSize: `${rampa(t, en, en + 0.7) * 100}% 14px`, backgroundPosition: '0 92%'}}>{children}</span>
  );
};

const Bienvenida = () => (
  <Escena de={0} a={8.9}>
    <Entra en={0.4} x={1160} y={130} desde="escala"><Icono n="birrete" tam={240} color={C.ambar} en={0.5} /></Entra>
    <Entra en={2.1} x={720} y={400} w={1140} estilo={{textAlign: 'center', fontSize: 150, fontWeight: 900}}>¡Bienvenidos!</Entra>
    <Entra en={5.2} x={720} y={610} w={1140} estilo={{textAlign: 'center', fontSize: 46, color: C.gris}}>
      Proyecto de investigación de maestría
    </Entra>
    <Entra en={6} x={1175} y={720} desde="escala"><Icono n="libro" tam={220} color={C.turquesa} en={6} /></Entra>
  </Escena>
);

const Titulo = () => (
  <Escena de={8.9} a={18}>
    <Entra en={9} x={760} y={110}><Rotulo>Título del proyecto</Rotulo></Entra>
    <Entra en={9.2} x={760} y={190} w={1100} estilo={{fontSize: 66, fontWeight: 800, lineHeight: 1.22}}>
      Fortalecimiento de la <Resalta en={10.2} color={C.turquesa}>comprensión lectora</Resalta> <Resalta en={11.2} color={C.ambar}>literal e inferencial</Resalta> a través del aprendizaje basado en secuencias didácticas transmedia y la literatura infantil
    </Entra>
    {[
      [14.4, 'enlace', 'Secuencias didácticas transmedia', C.violeta],
      [16.5, 'libro', 'Literatura infantil', C.coral],
    ].map(([en, icono, texto, color], i) => (
      <Entra key={texto} en={en} x={760 + i * 565} y={720} w={530} h={250}>
        <Caja color={color}><Icono n={icono} color={color} en={en} /><div style={{fontSize: 36, fontWeight: 700}}>{texto}</div></Caja>
      </Entra>
    ))}
  </Escena>
);

const Lugar = () => (
  <Escena de={18} a={25.2}>
    <Entra en={18.1} x={760} y={110}><Rotulo color={C.ambar}>¿Dónde se desarrolla?</Rotulo></Entra>
    <Lienzo>
      <Trazo d="M960 470H1260" en={21.6} color={C.gris} />
      <Trazo d="M1340 470H1640" en={23.2} color={C.gris} />
    </Lienzo>
    {[
      [18.8, 'persona', 'Segundo grado', 'Estudiantes', 760, C.turquesa],
      [20.6, 'birrete', 'I. E. M. Guacacallo', 'Institución Educativa Municipal', 1140, C.ambar],
      [23.2, 'pin', 'Pitalito, Huila', 'Colombia', 1520, C.coral],
    ].map(([en, icono, a, b, x, color]) => (
      <Entra key={a} en={en} x={x} y={300} w={340} h={420} desde="escala">
        <Caja color={color}>
          <Icono n={icono} tam={140} color={color} en={en} />
          <div style={{fontSize: 38, fontWeight: 800, lineHeight: 1.15}}>{a}</div>
          <div style={{fontSize: 27, color: C.gris}}>{b}</div>
        </Caja>
      </Entra>
    ))}
  </Escena>
);

const Persona = ({en, x, y, w, nombre, rol, color}) => {
  const iniciales = nombre.split(' ').filter((p) => p.length > 2).slice(0, 2).map((p) => p[0]).join('');
  return (
    <Entra en={en} x={x} y={y} w={w} h={170} desde="derecha">
      <Caja color={color} estilo={{flexDirection: 'row', justifyContent: 'flex-start', textAlign: 'left', gap: 24}}>
        <div style={{flex: 'none', width: 96, height: 96, borderRadius: 48, background: color, color: C.fondo, fontSize: 40, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{iniciales}</div>
        <div>
          <div style={{fontSize: 33, fontWeight: 800, lineHeight: 1.15}}>{nombre}</div>
          <div style={{fontSize: 24, color: C.gris}}>{rol}</div>
        </div>
      </Caja>
    </Entra>
  );
};

const Equipo = () => (
  <Escena de={25.2} a={41.1}>
    <Entra en={25.3} x={760} y={100}><Rotulo>Equipo de investigación</Rotulo></Entra>
    <Persona en={27.3} x={760} y={190} w={540} nombre="Francisco Caro Yépes" rol="Equipo investigador" color={C.turquesa} />
    <Persona en={28.9} x={1320} y={190} w={540} nombre="Jakeline Medina Polanía" rol="Equipo investigador" color={C.violeta} />
    <Persona en={30.7} x={760} y={390} w={540} nombre="Esneider Zapata Arias" rol="Equipo investigador" color={C.azul} />
    <Persona en={32.4} x={1320} y={390} w={540} nombre="Sandra Socorro Polanía Perlaza" rol="Equipo investigador" color={C.coral} />
    <Lienzo><Trazo d="M1310 580V640M990 690V640H1630V690" en={34.4} color={C.gris} grosor={5} /></Lienzo>
    <Persona en={36.2} x={760} y={690} w={540} nombre="Esteban Cerquera" rol="Docente tutor" color={C.ambar} />
    <Persona en={38.5} x={1300} y={690} w={580} nombre="Milagro de Jesús Pérez Pérez" rol="Dirección de grado" color={C.ambar} />
  </Escena>
);

const Interes = () => (
  <Escena de={41.1} a={48}>
    <Entra en={41.3} x={760} y={100}><Rotulo color={C.ambar}>¿De dónde surge el interés?</Rotulo></Entra>
    <Entra en={42.6} x={760} y={180} w={1100} estilo={{fontSize: 60, fontWeight: 800, lineHeight: 1.2}}>
      Fortalecer los procesos lectores desde los primeros años de escolaridad
    </Entra>
    {['Primeros años', 'Procesos lectores', 'Comprensión'].map((texto, i) => (
      <Entra key={texto} en={44.2 + i * 0.8} x={790 + i * 360} y={760 - i * 130} w={340} h={200 + i * 130}>
        <Caja color={[C.turquesa, C.azul, C.violeta][i]}>
          <Icono n={['persona', 'libro', 'idea'][i]} color={[C.turquesa, C.azul, C.violeta][i]} en={44.2 + i * 0.8} />
          <div style={{fontSize: 32, fontWeight: 700}}>{texto}</div>
        </Caja>
      </Entra>
    ))}
  </Escena>
);

const Propuesta = () => (
  <Escena de={48} a={55.1}>
    <Entra en={48.1} x={760} y={100}><Rotulo>La propuesta</Rotulo></Entra>
    <Lienzo>
      <Trazo d="M1010 530C1010 640 1230 600 1290 690" en={50.6} color={C.coral} />
      <Trazo d="M1610 530C1610 640 1390 600 1330 690" en={51.2} color={C.violeta} />
    </Lienzo>
    <Entra en={49.3} x={790} y={210} w={440} h={320} desde="izquierda">
      <Caja color={C.coral}><Icono n="libro" tam={130} color={C.coral} en={49.3} /><div style={{fontSize: 40, fontWeight: 800}}>Literatura infantil</div></Caja>
    </Entra>
    <Entra en={50.9} x={1390} y={210} w={440} h={320} desde="derecha">
      <Caja color={C.violeta}><Icono n="enlace" tam={130} color={C.violeta} en={50.9} /><div style={{fontSize: 38, fontWeight: 800}}>Secuencias didácticas transmedia</div></Caja>
    </Entra>
    <Entra en={50} x={1262} y={330} w={96} estilo={{fontSize: 110, fontWeight: 900, color: C.ambar, textAlign: 'center', lineHeight: 0.8}}>+</Entra>
    {['video', 'audio', 'imagen', 'pantalla', 'libro'].map((n, i) => (
      <Entra key={n} en={53.1 + i * 0.3} x={825 + i * 200} y={720} w={170} h={170} desde="escala">
        <Caja color={C.turquesa}><Icono n={n} en={53.1 + i * 0.3} /></Caja>
      </Entra>
    ))}
    <Entra en={53.3} x={760} y={925} w={1100} estilo={{textAlign: 'center', fontSize: 36, color: C.gris}}>Diferentes medios y recursos</Entra>
  </Escena>
);

const Experiencia = () => (
  <Escena de={55.1} a={62}>
    <Entra en={55.2} x={760} y={130}><Rotulo color={C.turquesa}>Transformar la lectura</Rotulo></Entra>
    <Entra en={55.9} x={760} y={220} w={1100} estilo={{fontSize: 74, fontWeight: 900, lineHeight: 1.15}}>Una experiencia más…</Entra>
    {[
      [57.7, 'estrella', 'Significativa', C.ambar],
      [59.1, 'manos', 'Participativa', C.turquesa],
      [60.3, 'idea', 'Motivadora', C.coral],
    ].map(([en, icono, texto, color], i) => (
      <Entra key={texto} en={en} x={760 + i * 375} y={430} w={350} h={420} desde="escala">
        <Caja color={color}><Icono n={icono} tam={170} color={color} en={en} /><div style={{fontSize: 44, fontWeight: 800}}>{texto}</div></Caja>
      </Entra>
    ))}
  </Escena>
);

export const EscenasVoz1 = () => (
  <>
    <Bienvenida />
    <Titulo />
    <Lugar />
    <Equipo />
    <Interes />
    <Propuesta />
    <Experiencia />
  </>
);
