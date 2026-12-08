import type { ExperienceStore, ExperienceUser, Person } from '../types';

export const PROMPTS = [
  { id: 'p1', text: 'Una conversación de la que podría hablar horas es…' },
  { id: 'p2', text: 'Lo que más valoro en una persona es…' },
  { id: 'p3', text: 'Mi idea de un domingo perfecto es…' },
  { id: 'p4', text: 'Algo que me cambió la forma de ver la vida fue…' },
  { id: 'p5', text: 'Estoy aprendiendo a…' },
  { id: 'p6', text: 'Una pequeña costumbre mía que me hace feliz es…' },
  { id: 'p7', text: 'Lo que busco en una relación es…' },
  { id: 'p8', text: 'Me siento más yo mismo/a cuando…' },
  { id: 'p9', text: 'Una opinión impopular que defiendo es…' },
  { id: 'p10', text: 'El mejor consejo que me han dado fue…' },
  { id: 'p11', text: 'Un libro, película o canción que cuenta quién soy es…' },
  { id: 'p12', text: 'Para mí, una buena primera conversación es aquella en la que…' },
];
export const INTERESTS = [
  'Lectura', 'Cine', 'Música', 'Viajes', 'Cocina', 'Senderismo', 'Deporte', 'Fotografía',
  'Videojuegos', 'Escritura', 'Arte', 'Tecnología', 'Naturaleza', 'Mascotas',
  'Voluntariado', 'Café', 'Baile', 'Idiomas', 'Meditación', 'Teatro',
];

export const PEOPLE: Person[] = [
  {
    id: 'alma', alias: 'Alma', age: 25, city: 'Caracas', gender: 'mujer',
    relationshipType: 'Algo auténtico', shade: 'violet', tagline: 'Las buenas historias merecen tiempo.', likesYou: true,
    bio: 'Colecciono primeras ediciones de libros que encuentro en ferias y conversaciones que terminan cuando ya amaneció. Me entusiasman las personas curiosas, las que preguntan más de lo que presumen y las que saben reírse de sus propias contradicciones. Soy de planes espontáneos, café largo y caminatas sin mapa. No busco a alguien idéntico a mí: quiero conocer mundos nuevos, con cariño, calma y una buena dosis de humor.',
    interests: ['Lectura', 'Café', 'Arte', 'Viajes', 'Cine'],
    answers: [
      { id: 'alma-1', prompt: 'Mi idea de un domingo perfecto es…', answer: 'Un mercado de libros usados, una mesa junto a la ventana y alguien que no mire el reloj.' },
      { id: 'alma-2', prompt: 'Lo que más valoro en una persona es…', answer: 'La ternura que aparece cuando nadie está mirando.' },
      { id: 'alma-3', prompt: 'Una opinión impopular que defiendo es…', answer: 'Las conversaciones incómodas son más románticas que las respuestas perfectas.' },
    ],
  },
  {
    id: 'nico', alias: 'Nico', age: 27, city: 'Caracas', gender: 'hombre',
    relationshipType: 'Una conexión real', shade: 'sage', tagline: 'Hagamos algo que valga la pena recordar.', likesYou: false,
    bio: 'Tengo una lista de restaurantes pequeños que quiero conocer y otra de canciones que suenan como una tarde de lluvia. Cocinar para otras personas es mi lenguaje secreto y mis amigos aseguran que hago demasiadas preguntas. Me importan la honestidad, el humor y las ganas de seguir aprendiendo. No creo en la gente perfecta; prefiero a quien se muestra tal como es y sabe construir confianza con el tiempo.',
    interests: ['Cocina', 'Música', 'Senderismo', 'Café'],
    answers: [
      { id: 'nico-1', prompt: 'Una conversación de la que podría hablar horas es…', answer: 'Por qué una canción puede llevarte a un día exacto de tu vida.' },
      { id: 'nico-2', prompt: 'Mi idea de un domingo perfecto es…', answer: 'Preparar pasta desde cero, poner un disco entero y compartir la sobremesa.' },
      { id: 'nico-3', prompt: 'Lo que busco en una relación es…', answer: 'Ser equipo sin dejar de ser dos personas distintas.' },
    ],
  },
  {
    id: 'renata', alias: 'Renata', age: 26, city: 'Caracas', gender: 'mujer',
    relationshipType: 'Algo que crezca', shade: 'copper', tagline: 'Me gustan las preguntas inesperadas.', likesYou: true,
    bio: 'Siempre estoy aprendiendo algo nuevo. Esta temporada son los idiomas y la cerámica, aunque todavía mis tazas tienen personalidad propia. Creo que la vida mejora cuando compartimos lo que nos apasiona, incluso si al principio parece pequeño. Soy amante de los planes tranquilos y de las aventuras que empiezan con “¿y si vamos?”. Si disfrutas de las conversaciones honestas y de hacer espacio para el otro, seguro tendremos de qué hablar.',
    interests: ['Arte', 'Idiomas', 'Teatro', 'Viajes', 'Naturaleza'],
    answers: [
      { id: 'renata-1', prompt: 'Estoy aprendiendo a…', answer: 'Tomarme el tiempo de disfrutar el proceso, incluso cuando la cerámica termina torcida.' },
      { id: 'renata-2', prompt: 'El mejor consejo que me han dado fue…', answer: 'No confundas la calma con la falta de emoción.' },
      { id: 'renata-3', prompt: 'Para mí, una buena primera conversación es aquella en la que…', answer: 'Se nos olvida pensar qué vamos a decir después.' },
    ],
  },
  {
    id: 'samuel', alias: 'Samuel', age: 29, city: 'Caracas', gender: 'hombre',
    relationshipType: 'Compartir camino', shade: 'blue', tagline: 'La curiosidad también es una forma de cariño.', likesYou: false,
    bio: 'Programo de día, toco guitarra de noche y a veces las dos cosas terminan mezclándose. Disfruto de las historias que cuentan las personas cuando se sienten cómodas y de los lugares donde se puede conversar sin música a todo volumen. Me gusta salir a caminar, descubrir cafeterías y conversar sobre ideas raras. Para mí, conocer a alguien empieza por escuchar con atención, no por tener las respuestas perfectas.',
    interests: ['Tecnología', 'Música', 'Videojuegos', 'Café'],
    answers: [
      { id: 'samuel-1', prompt: 'Una opinión impopular que defiendo es…', answer: 'Los silencios cómodos también son una gran conversación.' },
      { id: 'samuel-2', prompt: 'Lo que más valoro en una persona es…', answer: 'La capacidad de cambiar de opinión sin perder su esencia.' },
      { id: 'samuel-3', prompt: 'Mi idea de un domingo perfecto es…', answer: 'Una caminata larga, un concierto pequeño y una cena improvisada.' },
    ],
  },
  {
    id: 'vera', alias: 'Vera', age: 24, city: 'Caracas', gender: 'mujer',
    relationshipType: 'Una historia bonita', shade: 'rose', tagline: 'La vida siempre necesita una buena banda sonora.', likesYou: true,
    bio: 'Creo que cada ciudad tiene su propio ritmo y me encanta descubrirlo caminando. Soy fan de los conciertos íntimos, las películas que te hacen pensar y las personas que pueden pasar de una broma absurda a una conversación profunda. Me entusiasman los pequeños rituales: mandar una canción, guardar un asiento, recordar un detalle. No tengo un guion de cómo debería ser una relación, pero sí sé que quiero respeto, complicidad y mucha conversación.',
    interests: ['Cine', 'Música', 'Baile', 'Viajes', 'Escritura'],
    answers: [
      { id: 'vera-1', prompt: 'Una pequeña costumbre mía que me hace feliz es…', answer: 'Hacer playlists con nombres demasiado específicos para mis amigos.' },
      { id: 'vera-2', prompt: 'Lo que busco en una relación es…', answer: 'Sentir que la vida cotidiana también puede ser una aventura.' },
      { id: 'vera-3', prompt: 'Me siento más yo mismo/a cuando…', answer: 'Estoy cantando bajito mientras preparo el desayuno.' },
    ],
  },
  {
    id: 'dante', alias: 'Dante', age: 28, city: 'Caracas', gender: 'hombre',
    relationshipType: 'Conocer sin prisa', shade: 'gold', tagline: 'Las mejores cosas no siempre se planean.', likesYou: false,
    bio: 'Soy de los que se entusiasman explicando cómo funciona algo, pero también de los que se quedan callados escuchando una historia interesante. Me gustan los animales, los viajes sin itinerario excesivo y la cocina compartida. Quiero conocer a alguien con quien se pueda hablar con franqueza, hacer equipo y reírse en el camino. Mi plan favorito es uno simple que termina siendo inolvidable por la compañía.',
    interests: ['Mascotas', 'Naturaleza', 'Cocina', 'Deporte'],
    answers: [
      { id: 'dante-1', prompt: 'Algo que me cambió la forma de ver la vida fue…', answer: 'Aprender que escuchar bien puede ser más importante que tener razón.' },
      { id: 'dante-2', prompt: 'Mi idea de un domingo perfecto es…', answer: 'Desayuno tarde, una ruta verde y terminar cocinando con amigos.' },
      { id: 'dante-3', prompt: 'Lo que más valoro en una persona es…', answer: 'Que su palabra y sus acciones se parezcan.' },
    ],
  },
  {
    id: 'isa', alias: 'Isa', age: 25, city: 'Caracas', gender: 'mujer',
    relationshipType: 'Una conexión tranquila', shade: 'sage', tagline: 'Me gusta construir historias, no correr hacia ellas.', likesYou: false,
    bio: 'Me hace feliz aprender palabras nuevas, visitar museos y preparar cenas en las que siempre sobra comida. A veces me pierdo entre libros y otras veces me invento una excusa para salir al aire libre. No necesito que tengamos todos los gustos iguales, de hecho prefiero lo contrario: tengo curiosidad por las pequeñas pasiones de los demás. Lo que busco es una conexión donde haya admiración mutua, humor y conversaciones que continúen al día siguiente.',
    interests: ['Lectura', 'Cocina', 'Arte', 'Idiomas'],
    answers: [
      { id: 'isa-1', prompt: 'Una conversación de la que podría hablar horas es…', answer: 'Los lugares que todavía no conocemos y por qué queremos ir.' },
      { id: 'isa-2', prompt: 'Me siento más yo mismo/a cuando…', answer: 'Me dejan hacer preguntas sin miedo a parecer demasiado curiosa.' },
      { id: 'isa-3', prompt: 'El mejor consejo que me han dado fue…', answer: 'Haz espacio para lo que de verdad te importa.' },
    ],
  },
  {
    id: 'leo', alias: 'Leo', age: 27, city: 'Caracas', gender: 'hombre',
    relationshipType: 'Una relación genuina', shade: 'copper', tagline: 'Un buen café puede cambiar el día.', likesYou: true,
    bio: 'Si me pierdo en una ciudad, probablemente estoy buscando una librería o una cafetería pequeña. Me gusta conversar sobre música, entender los proyectos que emocionan a otras personas y aprender recetas que salen mejor a la segunda. Creo que las relaciones necesitan curiosidad, respeto y tiempo. Busco a alguien con quien compartir historias, improvisar planes y celebrar las pequeñas cosas sin sentir que todo debe ser extraordinario.',
    interests: ['Café', 'Lectura', 'Cocina', 'Música'],
    answers: [
      { id: 'leo-1', prompt: 'Lo que más valoro en una persona es…', answer: 'La coherencia, especialmente en los días difíciles.' },
      { id: 'leo-2', prompt: 'Mi idea de un domingo perfecto es…', answer: 'Salir por un café y regresar horas después con una historia.' },
      { id: 'leo-3', prompt: 'Estoy aprendiendo a…', answer: 'Disfrutar los planes que cambian a último minuto.' },
    ],
  },
  {
    id: 'luna', alias: 'Luna', age: 26, city: 'Caracas', gender: 'mujer',
    relationshipType: 'Algo especial', shade: 'violet', tagline: 'Una conversación puede ser un hogar.', likesYou: true,
    bio: 'Escribo notas en los márgenes de los libros, canto sin demasiado talento y me entusiasman los viajes largos en carretera. La forma en que alguien trata a los demás me dice mucho más que cualquier primera impresión. Me gustan los proyectos con intención, la gente que se apasiona por algo y los mensajes que llegan porque alguien recordó un detalle pequeño. Quisiera construir una conexión donde los dos podamos ser nosotros mismos, con humor y honestidad.',
    interests: ['Escritura', 'Viajes', 'Cine', 'Música'],
    answers: [
      { id: 'luna-1', prompt: 'Para mí, una buena primera conversación es aquella en la que…', answer: 'No necesitamos fingir que nos gusta todo lo mismo.' },
      { id: 'luna-2', prompt: 'Lo que busco en una relación es…', answer: 'Complicidad y libertad para seguir creciendo.' },
      { id: 'luna-3', prompt: 'Una pequeña costumbre mía que me hace feliz es…', answer: 'Dejar mensajes largos cuando una canción me recuerda a alguien.' },
    ],
  },
];

export const emptyProfile = (): ExperienceUser['profile'] => ({
  alias: '', city: 'Caracas', gender: 'mujer', lookingForGender: 'todos',
  relationshipType: 'relacion_seria', bio: '', interests: [], answers: [],
});
export const emptyPreferences = (): ExperienceUser['preferences'] => ({
  minAge: 22, maxAge: 35, city: 'Caracas', lookingForGender: 'todos',
});
export const freshStore = (): ExperienceStore => ({
  user: null,
  account: null,
  credential: null,
  reactions: [],
  matches: [],
  messages: [],
  blockedIds: [],
  reports: [],
  discoveryPaused: false,
  notificationsEnabled: true,
});
