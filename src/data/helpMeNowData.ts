export type WristbandColor = 'cobalt' | 'polar' | 'black';
export type ProfileKey = 'senior' | 'child' | 'athlete';
export type PlanId = 'monthly' | 'quarterly' | 'semiannual' | 'annual';

export interface WristbandColorOption {
  id: WristbandColor;
  shortLabel: string;
  label: string;
  swatchHex: string;
  borderHex: string;
}

export const WRISTBAND_COLOR_OPTIONS: WristbandColorOption[] = [
  {
    id: 'black',
    shortLabel: 'Gris Oscuro',
    label: 'Gris Grafito Mate',
    swatchHex: '#252B34',
    borderHex: '#11161D',
  },
  {
    id: 'cobalt',
    shortLabel: 'Azul Cobalto',
    label: 'Azul Intenso',
    swatchHex: '#0052CC',
    borderHex: '#003D99',
  },
  {
    id: 'polar',
    shortLabel: 'Blanco Polar',
    label: 'Blanco Hielo',
    swatchHex: '#EDF3FC',
    borderHex: '#9BBDF5',
  },
];

export interface ScrollyStage {
  id: string;
  stepNumber: string;
  rangeLabel: string;
  title: string;
  description: string;
  specLabel: string;
  anchorKey: 'qr' | 'strap' | 'clasp' | 'shield';
}

export interface RescueProfile {
  key: ProfileKey;
  tabLabel: string;
  fullName: string;
  age: number;
  conditionSummary: string;
  bloodType: string;
  allergies: string[];
  medications: string[];
  calmProtocol: string[];
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyPhone: string;
  wristbandId: string;
  lastUpdated: string;
}

export interface CareProfileCard {
  key: ProfileKey;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

export interface SecurityProtocol {
  index: string;
  title: string;
  description: string;
  detail: string;
}

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  billingCycle: string;
  totalPrice: number;
  monthlyEquivalent: string;
  savingsNote: string | null;
  popular: boolean;
  features: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const SCROLLY_STAGES: ScrollyStage[] = [
  {
    id: 'stage-qr',
    stepNumber: '01',
    rangeLabel: '0% – 25%',
    title: 'Código QR que no se borra',
    description:
      'Enfoca con la cámara del celular para desplegar los datos clave al instante, libre de cables o descargas.',
    specLabel: 'Lectura rápida · Grabado duradero',
    anchorKey: 'qr',
  },
  {
    id: 'stage-material',
    stepNumber: '02',
    rangeLabel: '25% – 50%',
    title: 'Elastómero clínico IP68',
    description:
      'Suave con la piel y totalmente sumergible. Pensado para uso continuo bajo ducha, lluvia o entrenamiento.',
    specLabel: 'Hipoalergénico · Sin látex',
    anchorKey: 'strap',
  },
  {
    id: 'stage-clasp',
    stepNumber: '03',
    rangeLabel: '50% – 75%',
    title: 'Anclaje doble reforzado',
    description:
      'Perno metálico y presilla de ajuste firme que evitan desprendimientos en movimiento o juegos.',
    specLabel: 'Acero 316L · Sujeción firme',
    anchorKey: 'clasp',
  },
  {
    id: 'stage-shield',
    stepNumber: '04',
    rangeLabel: '75% – 100%',
    title: 'Control remoto 24/7',
    description:
      'Edita tratamientos médicos cuando cambien o inhabilita el código al momento en caso de extravío.',
    specLabel: 'Cifrado TLS 1.3 · Pausa instantánea',
    anchorKey: 'shield',
  },
];

export const RESCUE_PROFILES: Record<ProfileKey, RescueProfile> = {
  senior: {
    key: 'senior',
    tabLabel: 'Persona Mayor',
    fullName: 'Ernesto Salgado',
    age: 76,
    conditionSummary: 'Memoria frágil · Presión arterial elevada',
    bloodType: 'O+',
    allergies: ['Penicilina y derivados', 'Sulfamidas'],
    medications: ['Donepezilo 10 mg (noche)', 'Losartán 50 mg (mañana)'],
    calmProtocol: [
      'Preséntate por tu nombre con tono sereno y mantén una postura tranquila.',
      'No lo contradigas si luce confundido; asegúrale que ya estás avisando a su hija.',
      'Invítalo a sentarse en un sitio con sombra mientras estableces contacto.',
    ],
    emergencyContactName: 'Lucía Salgado',
    emergencyContactRelation: 'Hija · Aviso prioritario',
    emergencyPhone: '+34 612 489 320',
    wristbandId: 'HMN-4082-SR',
    lastUpdated: 'Editado hace 3 días',
  },
  child: {
    key: 'child',
    tabLabel: 'Infantil / Colegio',
    fullName: 'Mateo Herrera',
    age: 8,
    conditionSummary: 'Sensibilidad sensorial (TEA) · Alergia severa',
    bloodType: 'A+',
    allergies: ['Frutos secos y cacahuete (Anafilaxia)', 'Huevo crudo'],
    medications: ['Autoinyector de adrenalina 0.15 mg en bolsillo frontal de mochila'],
    calmProtocol: [
      'Usa indicaciones breves y claras; aleja ruidos fuertes o aglomeraciones.',
      'Evita sujetarlo de forma brusca; dale espacio y verifica qué ingirió recientemente.',
      'Ante dificultad para respirar o inflamación, aplica el autoinyector en el muslo externo.',
    ],
    emergencyContactName: 'Carlos Herrera',
    emergencyContactRelation: 'Padre · Aviso prioritario',
    emergencyPhone: '+34 645 910 214',
    wristbandId: 'HMN-7194-KD',
    lastUpdated: 'Editado hoy',
  },
  athlete: {
    key: 'athlete',
    tabLabel: 'Deporte / Ruta',
    fullName: 'Sofía Mendoza',
    age: 32,
    conditionSummary: 'Diabetes Tipo 1 · Entrenamiento exterior',
    bloodType: 'O-',
    allergies: ['Sin reacciones farmacológicas registradas'],
    medications: ['Infusor subcutáneo de insulina (cintura izquierda)', 'Glucagón nasal en riñonera'],
    calmProtocol: [
      'Si está consciente pero desorientada o con temblor, administra 15 g de glucosa rápida.',
      'Si perdió el conocimiento, NO introduzcas líquidos ni alimentos en la boca.',
      'Colócala de costado en posición segura y llama al servicio médico indicando Diabetes Tipo 1.',
    ],
    emergencyContactName: 'Diego Mendoza',
    emergencyContactRelation: 'Hermano · Aviso prioritario',
    emergencyPhone: '+34 689 331 507',
    wristbandId: 'HMN-9351-SP',
    lastUpdated: 'Editado hace 1 semana',
  },
};

export const CARE_PROFILE_CARDS: CareProfileCard[] = [
  {
    key: 'senior',
    title: 'Personas Mayores',
    subtitle: 'Pérdida de memoria, orientación y rutinas diarias',
    description:
      'Acompaña cada paseo diario con respaldo inmediato. Quien ofrezca ayuda consulta en segundos diagnósticos, pautas de trato amable y números familiares.',
    highlights: [
      'Guía breve de trato tranquilo en primera pantalla',
      'Registro claro de dosis y medicamentos diarios',
      'Enlace directo de llamada hacia el familiar responsable',
    ],
  },
  {
    key: 'child',
    title: 'Infancia y Colegios',
    subtitle: 'Alergias alimentarias, excursiones y entorno escolar',
    description:
      'Resiste recreos, deporte y agua sin causar molestias. Brinda a docentes y monitores instrucciones precisas ante reacciones alérgicas o episodios de extravío.',
    highlights: [
      'Ajuste compacto con doble sujeción segura',
      'Indicaciones directas para profesores y cuidadores',
      'Ubicación exacta de la medicación de rescate',
    ],
  },
  {
    key: 'athlete',
    title: 'Actividad Física y Rutina',
    subtitle: 'Ciclismo, carrera en montaña y condiciones crónicas',
    description:
      'Sal a entrenar sin depender de pantallas bloqueadas ni baterías agotadas. Tu información clínica viaja contigo bajo lluvia, sudor o inmersión.',
    highlights: [
      'Resistente al agua salada, cloro y sudoración',
      'Grupo sanguíneo y alertas metabólicas visibles',
      'Envío voluntario de coordenadas desde el móvil auxiliar',
    ],
  },
];

export const SECURITY_PROTOCOLS: SecurityProtocol[] = [
  {
    index: '01.',
    title: 'Exposición selectiva de datos',
    description:
      'Decides exactamente qué campos son públicos ante una lectura. El sistema nunca exhibe direcciones particulares, identificaciones fiscales ni información bancaria.',
    detail: 'Selector independiente por cada dato clínico',
  },
  {
    index: '02.',
    title: 'Sin rastreadores ni emisiones continuas',
    description:
      'El brazalete es totalmente pasivo y no transmite señales inalámbricas. Solo se envían coordenadas si quien asiste acepta compartirlas desde su teléfono en el momento.',
    detail: 'Cero seguimiento en segundo plano',
  },
  {
    index: '03.',
    title: 'Desactivación con un toque',
    description:
      'Ante extravío o cambio de titular, bloquea el código desde tu panel web de inmediato. Cualquier lectura posterior dejará de mostrar el historial.',
    detail: 'Suspensión efectiva en menos de 2 segundos',
  },
  {
    index: '04.',
    title: 'Conexión cifrada y edición en línea',
    description:
      'Cada consulta viaja bajo protocolo seguro. Cambia dosis, teléfonos o avisos médicos desde casa sin tener que sustituir la pulsera física.',
    detail: 'Transporte TLS 1.3 · Panel familiar privado',
  },
];

export const ACTIVATION_STEPS = [
  {
    step: '1',
    title: 'Abre tu espacio familiar',
    description:
      'Registra un acceso único para administrar uno o varios brazaletes de tus seres queridos desde cualquier navegador.',
  },
  {
    step: '2',
    title: 'Carga los datos de urgencia',
    description:
      'Anota grupo sanguíneo, alergias, tratamientos vigentes, pautas de calma y los teléfonos de contacto prioritarios.',
  },
  {
    step: '3',
    title: 'Asocia tu pulsera HelpMeNow',
    description:
      'Lee el código por primera vez con tu cámara para enlazarlo al perfil creado. Quedará operativo todo el año.',
  },
];

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'monthly',
    name: 'Plan Mensual',
    billingCycle: 'Renovación cada mes',
    totalPrice: 5.9,
    monthlyEquivalent: '$5.90/mes',
    savingsNote: null,
    popular: false,
    features: [
      'Hoja de emergencia disponible 24/7',
      'Modificaciones ilimitadas desde tu cuenta',
      'Llamada directa y envío de mapa para quien auxilia',
      'Suspensión remota instantánea en caso de pérdida',
    ],
  },
  {
    id: 'quarterly',
    name: 'Plan Trimestral',
    billingCycle: 'Renovación cada 3 meses',
    totalPrice: 15,
    monthlyEquivalent: '$5.00/mes',
    savingsNote: 'Ahorra 15%',
    popular: false,
    features: [
      'Hoja de emergencia disponible 24/7',
      'Modificaciones ilimitadas desde tu cuenta',
      'Llamada directa y envío de mapa para quien auxilia',
      'Suspensión remota instantánea en caso de pérdida',
    ],
  },
  {
    id: 'semiannual',
    name: 'Plan Semestral',
    billingCycle: 'Renovación cada 6 meses',
    totalPrice: 28.5,
    monthlyEquivalent: '$4.75/mes',
    savingsNote: 'Ahorra 5%',
    popular: true,
    features: [
      'Hoja de emergencia disponible 24/7',
      'Modificaciones ilimitadas desde tu cuenta',
      'Llamada directa y envío de mapa para quien auxilia',
      'Suspensión remota instantánea en caso de pérdida',
      'Hasta 3 teléfonos familiares de aviso rápido',
    ],
  },
  {
    id: 'annual',
    name: 'Plan Anual',
    billingCycle: 'Un solo cargo al año',
    totalPrice: 54,
    monthlyEquivalent: '$4.50/mes',
    savingsNote: 'Ahorra 10%',
    popular: false,
    features: [
      'Hoja de emergencia disponible 24/7',
      'Modificaciones ilimitadas desde tu cuenta',
      'Llamada directa y envío de mapa para quien auxilia',
      'Suspensión remota instantánea en caso de pérdida',
      'Contactos ilimitados e historial de lecturas',
    ],
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-app',
    question: '¿Hace falta instalar una aplicación para leer el brazalete?',
    answer:
      'No es necesario instalar nada. Basta apuntar con la cámara estándar de cualquier teléfono iOS o Android para abrir la hoja clínica en el navegador en un par de segundos.',
  },
  {
    id: 'faq-battery',
    question: '¿Necesita cargarse o depende de Bluetooth?',
    answer:
      'Tampoco. Al ser un código QR grabado de forma permanente sobre la silicona, no lleva pilas ni piezas electrónicas y sigue funcionando tras sumergirse en piscina, mar o ducha.',
  },
  {
    id: 'faq-gps',
    question: '¿El brazalete rastrea la ubicación de forma continua?',
    answer:
      'No realiza seguimiento constante para proteger la privacidad y prescindir de batería. Cuando alguien asiste al portador y pulsa enviar ubicación en la hoja, su propio teléfono solicita permiso para mandar las coordenadas al contacto familiar.',
  },
  {
    id: 'faq-edit',
    question: '¿Puedo cambiar medicamentos o teléfonos sin comprar otra pulsera?',
    answer:
      'Sí. Entras a tu cuenta web de HelpMeNow, actualizas cualquier dato médico o número telefónico y el cambio queda reflejado de inmediato en el mismo código grabado.',
  },
  {
    id: 'faq-pricing',
    question: '¿Cómo se compone el costo de la pulsera y el servicio?',
    answer:
      'Abonas $25 una única vez por la pulsera física en el color y talla elegidos, más el plan de disponibilidad digital que prefieras (Mensual $5.90, Trimestral $15, Semestral $28.50 o Anual $54) para mantener la ficha segura en línea.',
  },
  {
    id: 'faq-lost',
    question: '¿Qué pasa si la pulsera se extravía?',
    answer:
      'Desde tu panel privado puedes pausar el código al instante. Si alguien la escanea después, verá únicamente un aviso de identificador suspendido sin acceso a datos personales.',
  },
];
