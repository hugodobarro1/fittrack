// La biblioteca de ejercicios para hacer en casa. Una línea por ejercicio:
//   nombre | dónde se nota | material | dibujo | marcas | cómo se hace | otros nombres
// material: m mancuernas, b barra, a banco, d barra de dominadas, g bandas, p paralelas; vacío, tu cuerpo.
// marcas: c sin kilos (solo cuenta repeticiones), s se aguanta un tiempo (en SEGUNDOS, de ejercicios.js), l cada lado por separado.
// El nombre dice qué peso se apunta (comoSePesa): «con mancuernas», por mano; «con mancuerna», la que hay; «con barra», contando la barra.
import { EXERCISE_LIBRARY } from "./ejercicios.js";
import { ponCatalogo } from "../lib/catalogo.js";

const T = {
Pecho: `
Flexiones|pecho, tríceps||0077|c|Manos algo más abiertas que los hombros;Cuerpo recto de cabeza a talones;Pecho hasta casi tocar el suelo|push up, lagartijas, planchas de pecho
Flexiones con las manos en el banco|pecho, tríceps|a||c|Manos al borde del banco, bien firme;Cuanto más alto, más fácil;Cuerpo recto, sin hundir la cadera|flexiones inclinadas, faciles
Flexiones con los pies en el banco|pecho alto, hombro|a|0075|c|Pies en el banco, manos en el suelo;Abdomen apretado para no arquear la espalda;Baja despacio|flexiones declinadas, dificiles
Flexiones de rodillas|pecho, tríceps|||c|Apoya las rodillas y cruza los pies;Recto de la cabeza a las rodillas;Pecho hasta casi tocar el suelo|faciles
Flexiones abiertas|pecho|||c|Manos bastante más abiertas que los hombros;Baja hasta notar estirado el pecho;No dejes caer la cadera|
Flexiones con mancuernas de apoyo|pecho|m||c|Agarra las mancuernas apoyadas en el suelo, que no rueden;Baja un poco más que en una flexión normal;Muñecas rectas|profundas
Press en el suelo con mancuernas|pecho, tríceps|m|||Tumbado en el suelo, rodillas dobladas;Baja hasta que los codos toquen suave;Codos a unos 45° del cuerpo|floor press
Press en el suelo con barra|pecho, tríceps|b|||Tumbado en el suelo, barra sobre el pecho;Codos hasta tocar el suelo sin rebotar;Saca la barra de unos apoyos, no a pulso|floor press
Press banca ancho con barra|pecho|b a|0082||Agarre algo más ancho de lo normal;Baja la barra al centro del pecho;Sin compañía ni topes, nunca al fallo|bench press
Press inclinado con barra|pecho alto, hombro|b a|0043||Banco a unos 30 grados;Baja la barra a la parte alta del pecho;Sin compañía ni topes, nunca al fallo|incline bench press
Press inclinado neutro con mancuernas|pecho alto|m a|0059||Banco a 30 grados, palmas enfrentadas;Codos cerca del cuerpo;Junta arriba sin chocar|martillo
Press neutro con mancuernas|pecho, tríceps|m a|||Tumbado, palmas enfrentadas;Codos cerca del cuerpo, amable con el hombro;Empuja sin bloquear de golpe|martillo
Press apretado con mancuernas|pecho|m a|||Mancuernas juntas y apretadas una contra otra;No dejes de apretar en todo el recorrido;Sube y baja despacio|squeeze press
Press a una mano con mancuerna|pecho, core|m a|0068|l|La otra mano, en el abdomen;Que el cuerpo no gire hacia el peso;Pies firmes en el suelo|unilateral
Aperturas inclinadas con mancuernas|pecho alto|m a|0062||Banco a 30 grados, codos algo doblados;Abre hasta notar estirado el pecho;Cierra como si abrazaras un árbol|incline fly
Aperturas a una mano con mancuerna|pecho|m a|0071|l|Codo algo doblado todo el rato;Abre despacio y sin girar el cuerpo;La otra mano puede sujetar el banco|fly
Aperturas en el suelo con mancuernas|pecho|m|||Tumbado en el suelo, codos algo doblados;El suelo te para: no fuerces el hombro;Cierra arriba sin chocar|fly
Press de pecho con banda|pecho, tríceps|g||c|Pasa la banda por la espalda o sujétala a tu altura;Empuja al frente hasta estirar los brazos;Vuelve despacio, sin que te arrastre|goma
Press inclinado con banda|pecho alto|g a|0044|c|La banda por debajo del banco;Empuja hacia arriba a la vez con las dos manos;Baja despacio|goma
Cruce con bandas|pecho|g|0050|c|Bandas sujetas a los lados, a la altura del pecho;Lleva las manos al centro con los codos algo doblados;Aguanta un segundo y vuelve despacio|cruce de poleas, aperturas, goma
Fondos en paralelas|pecho, tríceps|p|0054|c|Inclina un poco el cuerpo hacia delante;Baja hasta que el codo haga ángulo recto;Si molesta el hombro, baja menos|dips`,
Espalda: `
Dominadas supinas|espalda, bíceps|d||c|Palmas hacia ti, a la anchura de los hombros;Empieza colgado, con los hombros activos;Barbilla por encima de la barra|chin up
Dominadas agarre estrecho|espalda, bíceps|d|0090|c|Manos casi juntas;Lleva el pecho hacia las manos;Baja hasta estirar los brazos|neutras, pull up
Dominadas agarre ancho|espalda|d|0091|c|Manos bastante más abiertas que los hombros;Tira con los codos hacia abajo;Sin balancearte|pull up
Dominadas negativas|espalda|d||c|Sube con un salto o desde una silla;Baja tan despacio como puedas, 4 o 5 segundos;Ideales para conseguir tus primeras dominadas|excentricas, faciles
Dominadas con ayuda de banda|espalda|d g||c|Cuelga la banda de la barra y apoya un pie o la rodilla;La banda ayuda más abajo;Sube sin impulso|asistidas, goma
Dominadas escapulares|espalda alta|d||c|Colgado y con los brazos rectos;Baja los hombros, alejándolos de las orejas;Recorrido corto y controlado|escapulas
Colgarse de la barra|agarre, espalda|d||cs|Brazos estirados y hombros activos;Respira tranquilo;Suelta antes de que se abran las manos|dead hang, colgado
Remo invertido|espalda, bíceps|b|0086|c|Tumbado bajo una barra fija y firme, a la altura de la cadera;Cuerpo recto como una tabla;Lleva el pecho a la barra|remo con el peso del cuerpo, australianas, body row
Remo supino con barra|espalda, bíceps|b|0026||Palmas hacia delante, cadera atrás;Lleva la barra al ombligo;Espalda recta en todo momento|bent over row
Remo Pendlay con barra|espalda|b|||La barra sale del suelo en cada repetición;Tronco paralelo al suelo;Tira rápido y baja controlando|bent over row
Remo con mancuernas|espalda|m|||Cadera atrás y espalda recta;Lleva los codos hacia atrás, pegados;Baja hasta estirar los brazos|bent over row, dos manos
Remo en banco inclinado con mancuernas|espalda|m a|||Tumbado boca abajo en el banco a 30 o 45 grados;Codos atrás, junta los omóplatos;La zona lumbar descansa|remo con apoyo, chest supported
Remo con banda|espalda|g||c|Pisa la banda, cadera atrás y espalda recta;Lleva las manos a la cadera;Vuelve despacio|goma
Remo sentado con banda|espalda|g||c|Sentado, la banda por la planta de los pies;Pecho alto y codos pegados;No te eches hacia atrás|goma
Jalón con banda|espalda|g d||c|Banda colgada de la barra, tú de rodillas;Lleva los codos a los costados;Sube despacio hasta estirar|polea al pecho, goma
Jalón con los brazos rectos con banda|espalda|g d||c|Banda colgada en alto;Baja las manos hasta los muslos con los brazos casi rectos;Aprieta los costados|pullover de pie, goma
Pullover con barra|espalda, pecho|b a|0045||Tumbado, barra sobre el pecho y codos algo doblados;Llévala detrás de la cabeza hasta donde no moleste;Vuelve sin arquear la lumbar|
Encogimientos con mancuernas|trapecio|m|0005||Brazos colgando, sin doblar los codos;Sube los hombros hacia las orejas;Aguanta un segundo arriba|shrugs
Encogimientos con barra|trapecio|b|0030||Barra delante de los muslos;Hombros arriba, sin girarlos;Baja despacio|shrugs
Superman|lumbar, glúteo||0105|c|Tumbado boca abajo, brazos al frente;Levanta a la vez brazos y piernas, poco;Mira al suelo para no forzar el cuello|hiperextension, lumbares
Ángeles boca abajo|espalda alta|||c|Boca abajo, brazos despegados del suelo;Llévalos de la cabeza a la cadera, como en la nieve;Despacio y sin forzar|postura
Peso muerto con barra|espalda, glúteo, femoral|b|0099||Barra pegada a las espinillas;Espalda recta y pecho alto antes de tirar;Empuja el suelo, no tires con la espalda|deadlift
Peso muerto sumo con barra|glúteo, espalda|b|||Pies muy abiertos y puntas hacia fuera;Manos por dentro de las piernas;Rodillas hacia fuera al subir|deadlift`,
Hombros: `
Press militar de pie con barra|hombro, tríceps|b|||Barra en la clavícula, codos algo adelante;Aprieta glúteos y abdomen;Empuja recto y mete la cabeza al pasar la barra|overhead press, press de hombros
Press militar sentado con barra|hombro, tríceps|b a|0004||Respaldo casi recto;Baja la barra hasta la barbilla;Sin arquear la espalda|press de hombros
Press muy inclinado con mancuernas|hombro, pecho alto|m a|0031||Banco a unos 60 grados;Codos algo por delante del cuerpo;Empuja hacia el techo|press de hombros
Press Arnold con mancuernas|hombro|m|||Empieza con las palmas hacia ti;Gira las manos mientras subes;Deshaz el giro al bajar|press de hombros
Press de hombro a una mano con mancuerna|hombro, core|m|0038|l|Aprieta el abdomen para no doblarte;Empuja recto hacia arriba;Baja hasta la oreja|press de hombros
Press de empuje con barra|hombro, pierna|b|||Dobla un poco las rodillas y empuja con las piernas;Los brazos solo acaban el movimiento;Baja con control|push press
Press de hombro con banda|hombro, tríceps|g||c|Pisa la banda con los pies;Manos a la altura de las orejas;Empuja hacia arriba sin arquearte|goma
Flexiones en pica|hombro, tríceps|||c|Cadera alta, el cuerpo como una V al revés;Baja la cabeza hacia el suelo, entre las manos;Cuanto más alta la cadera, más difícil|pike push up
Pino contra la pared|hombro, core|||cs|Sube los pies por la pared, de cara a ella;Empuja el suelo con los brazos rectos;Baja antes de cansarte del todo|handstand, vertical
Elevaciones frontales con mancuernas|hombro delantero|m|0033||Brazos casi rectos;Sube hasta la altura de los ojos;Sin balancear el cuerpo|front raise
Elevaciones frontales con barra|hombro delantero|b|||Barra delante de los muslos;Sube hasta la altura de los hombros;Poco peso|front raise
Elevaciones laterales sentado con mancuernas|hombro lateral|m a|||Sentado al borde, sin impulso;Sube hasta la altura de los hombros;Baja en 3 segundos|lateral raise
Elevación lateral a una mano con mancuerna|hombro lateral|m||l|Sujétate con la otra mano a algo firme;Codo algo más alto que la muñeca;Sin encoger el hombro|lateral raise
Elevaciones laterales con banda|hombro lateral|g||c|Pisa la banda;Sube hasta la altura de los hombros;Frena al bajar|goma, lateral raise
Remo al mentón con barra|hombro, trapecio|b|0014||Agarre a la anchura de los hombros;Los codos mandan, solo hasta el pecho;Si pellizca el hombro, déjalo|upright row
Remo al mentón con mancuernas|hombro, trapecio|m|0016||Mancuernas cerca del cuerpo;Codos hasta la altura del hombro, no más;Baja despacio|upright row
Remo al mentón a una mano con mancuerna|hombro, trapecio|m|0039|l|Sujétate con la otra mano;Sube el codo hasta el hombro;No te inclines|upright row
Remo al mentón con banda|hombro, trapecio|g|0094|c|Pisa la banda;Codos hasta la altura del hombro;Frena al bajar|goma, upright row
Pájaros con mancuernas|hombro trasero|m|||Cadera atrás y espalda recta;Abre los brazos como alas, codos algo doblados;Poco peso y sin tirones|rear delt, elevaciones posteriores
Pájaros tumbado con mancuernas|hombro trasero|m a|0023||Boca abajo en el banco;Abre los brazos hasta la altura del cuerpo;Junta los omóplatos|rear delt, elevaciones posteriores
Pájaros con la frente apoyada con mancuernas|hombro trasero|m a|0032||Frente en el respaldo, para no balancearte;Abre los brazos con los codos algo doblados;Baja despacio|rear delt, elevaciones posteriores
Pájaro a una mano con mancuerna|hombro trasero|m a|0037|l|Boca abajo en el banco;Abre el brazo hasta la altura del cuerpo;Sin girar el tronco|rear delt
Remo abierto con mancuerna|hombro trasero, espalda|m a|0024|l|Rodilla y mano en el banco;Sube con el codo separado del cuerpo;Para a la altura del hombro|rear delt row
Remo al pecho con barra|hombro trasero, espalda|b|0028||Cadera atrás y espalda recta;Codos abiertos, barra hacia el pecho;Menos peso que en el remo normal|rear delt row
Aperturas inversas con banda|hombro trasero|g|0020|c|Banda sujeta delante, a la altura del pecho;Abre los brazos casi rectos;Aguanta un segundo atrás|goma, pajaros
Separar la banda|hombro trasero, postura|g||c|Banda delante del pecho, brazos rectos;Ábrela hasta tocarte el pecho;Hombros lejos de las orejas|pull apart, goma
Tirón a la cara con banda|hombro trasero, postura|g||c|Banda sujeta a la altura de los ojos;Lleva las manos a las orejas con los codos altos;Aguanta un segundo|face pull, goma
Rotación externa con banda|manguito del hombro|g||cl|Codo pegado al costado, en ángulo recto;Gira la mano hacia fuera;Poca tensión y despacio|rehabilitacion, goma
Rotación externa tumbado con mancuerna|manguito del hombro|m||l|De lado, codo pegado al costado;Sube la mano sin separar el codo;Con muy poco peso|rehabilitacion`,
Bíceps: `
Curl con barra|bíceps|b|0211||Codos quietos, pegados al cuerpo;Sube sin echarte atrás;Baja hasta estirar casi del todo|barbell curl
Curl ancho con barra|bíceps|b|0250||Manos más abiertas que los hombros;Codos quietos;Baja despacio|barbell curl
Curl cerrado con barra|bíceps|b|0219||Manos más juntas que los hombros;Si molesta la muñeca, abre un poco;Sin balancearte|barbell curl
Curl arrastrado con barra|bíceps|b|0222||La barra sube rozando el cuerpo;Lleva los codos hacia atrás;Menos peso que en el curl normal|drag curl
Curl inverso con barra|antebrazo, bíceps|b|||Palmas hacia abajo;Muñecas rectas;Poco peso|reverse curl
Curl martillo con mancuernas|bíceps, antebrazo|m|0227||Palmas enfrentadas todo el rato;Codos pegados;Las dos manos a la vez|hammer curl
Curl martillo alterno con mancuernas|bíceps, antebrazo|m|0213||Palmas enfrentadas, primero una mano y luego la otra;Cuenta las repeticiones de cada brazo;Sin balancearte|hammer curl
Curl martillo cruzado con mancuernas|bíceps, antebrazo|m|0221||Lleva la mancuerna hacia el hombro contrario;Primero un brazo y luego el otro;Codo quieto|hammer curl
Curl alterno con mancuernas|bíceps|m|0223||Primero un brazo y luego el otro;Gira la palma hacia arriba al subir;Cuenta las repeticiones de cada brazo|biceps curl
Curl sentado con mancuernas|bíceps|m a|0243||Sentado, espalda recta;Codos quietos a los lados;Gira la palma hacia arriba|biceps curl
Curl inclinado con mancuernas|bíceps|m a|0228||Recostado a unos 45 grados, brazos colgando;Codos quietos, detrás del cuerpo;Baja hasta notar el estiramiento|incline curl
Curl de concentración con mancuerna|bíceps|m a|0220|l|Sentado, codo apoyado en el muslo;Sube sin mover el hombro;Aprieta un segundo arriba|concentration curl
Curl predicador con mancuerna|bíceps|m a|0248|l|Brazo apoyado en el respaldo inclinado;Baja despacio y sin estirar de golpe;Sube sin despegar el codo|preacher curl
Curl araña con mancuernas|bíceps|m a|0225||Boca abajo en el banco inclinado;Brazos colgando, codos quietos;Aprieta arriba|spider curl
Curl araña con barra|bíceps|b a|0215||Boca abajo en el banco inclinado;Brazos colgando, codos quietos;Aprieta arriba|spider curl
Curl Zottman con mancuernas|bíceps, antebrazo|m|0251||Sube con las palmas hacia arriba;Gira arriba y baja con las palmas hacia abajo;Baja en 3 segundos|
Curl inverso con mancuernas|antebrazo, bíceps|m|0257||Palmas hacia abajo;Muñecas rectas;Poco peso|reverse curl
Curl de muñeca con mancuernas|antebrazo|m a|||Antebrazos apoyados en los muslos, palmas arriba;Mueve solo las muñecas;Recorrido completo y despacio|wrist curl
Curl con banda|bíceps|g|0261|c|Pisa la banda;Codos pegados al cuerpo;Frena al bajar|goma`,
Tríceps: `
Flexiones diamante|tríceps, pecho||0188|c|Manos juntas bajo el pecho;Codos hacia atrás, no hacia fuera;Si cuesta, apoya las rodillas|push up, cerradas
Fondos en banco|tríceps|a|0162|c|Manos al borde del banco, cerca del cuerpo;Baja hasta que el codo haga ángulo recto;Con las rodillas dobladas es más fácil|dips
Press cerrado con barra|tríceps, pecho|b a|0049||Manos a la anchura de los hombros;Codos pegados al cuerpo;Sin compañía ni topes, nunca al fallo|close grip bench press
Press JM con barra|tríceps|b a|0175||Entre un press cerrado y un press francés;Baja la barra hacia la barbilla;Empieza con muy poco peso|
Press Tate con mancuernas|tríceps|m a|0203||Codos hacia fuera, palmas hacia los pies;Baja las mancuernas al centro del pecho;Solo se mueve el antebrazo|
Press francés con barra|tríceps|b a|0183||Baja la barra hacia la frente, con cuidado;Codos quietos, mirando al techo;Nunca al fallo|skull crusher, extension
Press francés inclinado con barra|tríceps|b a|0174||Banco a unos 45 grados;Baja la barra por detrás de la cabeza;Codos quietos|skull crusher
Press francés inclinado con mancuernas|tríceps|m a|0209||Banco a unos 45 grados;Baja las mancuernas a los lados de la cabeza;Codos quietos|skull crusher
Press francés a una mano con mancuerna|tríceps|m a|0187|l|Sujétate el codo con la otra mano;Baja hacia la oreja;Estira del todo arriba|skull crusher
Extensión sobre la cabeza con mancuerna|tríceps|m|0198||Una mancuerna con las dos manos;Baja por detrás de la cabeza;Codos cerca de las orejas|overhead extension, copa
Extensión sentado con mancuerna|tríceps|m a|0194||Sentado, espalda apoyada;Baja por detrás de la cabeza;Codos cerca de las orejas|overhead extension, copa
Extensión a una mano con mancuerna|tríceps|m a|0173|l|Codo junto a la oreja, quieto;Baja por detrás de la cabeza;Estira sin dar tirón|overhead extension
Extensión sobre la cabeza con barra|tríceps|b|0201||Agarre estrecho;Aprieta el abdomen para no arquearte;Solo se mueve el antebrazo|overhead extension
Extensión sentado con barra|tríceps|b a|0193||Sentado, agarre estrecho;Baja por detrás de la cabeza;Codos mirando al frente|overhead extension
Patada de tríceps con mancuerna|tríceps|m a|0204|l|Rodilla y mano en el banco;Brazo pegado al cuerpo y paralelo al suelo;Estira el codo del todo y aguanta|kickback
Patada de tríceps con mancuernas|tríceps|m|0197||Cadera atrás y espalda recta;Codos altos y quietos;Estira los dos a la vez|kickback
Extensión de tríceps con banda|tríceps|g d||c|Banda colgada en alto;Codos pegados al cuerpo;Empuja hacia abajo hasta estirar|pushdown, polea, goma
Extensión sobre la cabeza con banda|tríceps|g||c|Pisa la banda, manos detrás de la cabeza;Codos mirando al frente;Estira hacia el techo|goma`,
Pierna: `
Sentadilla|pierna entera|||c|Pies a la anchura de los hombros;Baja como si te sentaras, pecho alto;Talones siempre en el suelo|sentadilla de aire, air squat, sin peso
Sentadilla con barra|cuádriceps, glúteo|b|0122||Barra sobre el trapecio, no en el cuello;Rodillas hacia donde miran los pies;Con soportes y topes: sin ellos, mejor con mancuernas|back squat, trasera
Sentadilla frontal con barra|cuádriceps|b|0138||Barra apoyada en los hombros, codos altos;Tronco lo más recto posible;Si se caen los codos, para|front squat
Sentadilla abierta con barra|cuádriceps, glúteo|b|0160||Pies bastante más abiertos que los hombros;Rodillas hacia fuera;Baja hasta donde la espalda siga recta|wide squat
Sentadilla Zercher con barra|cuádriceps, core|b|0161||Barra en el pliegue de los codos, con una toalla;Pecho alto;Baja entre las rodillas|
Sentadilla hack con barra|cuádriceps|b|0125||La barra, detrás de las piernas;Sube empujando con toda la planta;Espalda recta|
Sentadilla al banco con barra|pierna, glúteo|b a|0133||Baja hasta rozar el banco, sin dejarte caer;No te sientes a descansar;Empuja con toda la planta|box squat
Sentadilla al banco con mancuernas|pierna, glúteo|m a|0136||Una mancuerna en cada mano;Baja hasta rozar el banco;Buena para aprender la sentadilla|box squat
Sentadilla al banco a una pierna|pierna, equilibrio|a||cl|Siéntate despacio con una sola pierna;Brazos al frente para no caerte;Si cuesta, ayúdate con el otro pie|pistol squat
Sentadilla sumo con mancuerna|glúteo, aductor|m|0152||Pies muy abiertos, puntas hacia fuera;La mancuerna cuelga entre las piernas;Rodillas hacia fuera|plie
Sentadilla dividida con mancuernas|pierna, glúteo|m||l|Un pie delante y otro detrás, sin moverlos;Baja recto hasta casi tocar con la rodilla;Empuja con el pie de delante|split squat
Sentadilla lateral con barra|aductor, pierna|b|0131||Pies muy abiertos;Baja hacia un lado y luego hacia el otro;Empieza con la barra vacía|cossack
Sentadilla con banda|pierna|g|0155|c|Pisa la banda y llévala a los hombros;Baja despacio;Empuja con toda la planta|goma
Sentadilla con salto|pierna, potencia|||c|Baja a media sentadilla y salta;Cae suave, con las rodillas dobladas;Si te molestan las rodillas, sáltatela|jump squat
Sentadilla en la pared|cuádriceps|||cs|Espalda en la pared, rodillas en ángulo recto;Peso en los talones;Respira, no aguantes el aire|isometrica, silla, wall sit
Zancada con barra|pierna, glúteo|b|0114|l|Barra sobre el trapecio;Paso largo y tronco recto;Empieza con la barra vacía|lunge
Zancada atrás|pierna, glúteo|||cl|Da un paso largo hacia atrás;Rodilla casi hasta el suelo;Empuja con el pie de delante|lunge, reverse lunge, estocada, desplante
Zancada atrás con mancuernas|pierna, glúteo|m|0129|l|Da un paso largo hacia atrás;Más amable con la rodilla que hacia delante;Empuja con el pie de delante|lunge, reverse lunge, estocada
Zancada atrás con barra|pierna, glúteo|b|0128|l|Barra sobre el trapecio;Paso largo hacia atrás, tronco recto;Mejor con soportes|lunge, reverse lunge
Zancada andando con mancuernas|pierna, glúteo|m|0121|l|Avanza un paso en cada repetición;Rodilla de atrás casi al suelo;Tronco recto|walking lunge, estocada
Zancada lateral con mancuerna|aductor, glúteo|m||l|Mancuerna pegada al pecho;Paso ancho a un lado, la otra pierna recta;Cadera atrás|side lunge
Zancada con salto|pierna, potencia|||cl|Cambia de pierna en el aire;Cae suave;Pocas repeticiones y bien hechas|jump lunge
Subida al banco|pierna, glúteo|a||cl|Pie entero sobre el banco, bien firme;Sube sin impulsarte con el de abajo;Baja despacio|step up, escalon
Subida al banco con mancuernas|pierna, glúteo|m a|0137|l|Pie entero sobre el banco, bien firme;Sube sin impulsarte con el de abajo;Baja despacio|step up, escalon
Subida al banco con barra|pierna, glúteo|b a|0134|l|Barra sobre el trapecio;Pie entero sobre el banco;Poco peso: lo difícil es el equilibrio|step up
Peso muerto con mancuernas|glúteo, femoral, espalda|m|0107||Mancuernas a los lados de las piernas;Espalda recta, pecho alto;Empuja el suelo con los pies|deadlift
Peso muerto rumano con mancuernas|femoral, glúteo|m|||Cadera atrás, rodillas un poco dobladas;Mancuernas rozando las piernas;Baja hasta notar tirar por detrás|romanian deadlift, rdl
Peso muerto a una pierna con mancuerna|femoral, equilibrio|m||l|La mancuerna, en la mano contraria a la pierna de apoyo;Cadera recta, sin abrirla;Sujétate a algo si te vas|single leg deadlift
Peso muerto a una mano con barra|espalda, core|b|0150|l|La barra a un lado, como una maleta;No te inclines hacia el peso;Empuja con las piernas|suitcase deadlift
Buenos días con barra|femoral, lumbar|b|0101||Barra sobre el trapecio, muy poco peso;Cadera atrás, espalda recta;Baja hasta notar tirar por detrás|good morning
Buenos días con banda|femoral, glúteo|g||c|Pisa la banda y pásala por los hombros;Cadera atrás;Sube apretando los glúteos|good morning, goma
Curl femoral con mancuerna|femoral|m a|||Boca abajo en el banco, mancuerna entre los pies;Dobla las rodillas despacio;Que alguien te la coloque o empieza con muy poco peso|leg curl, isquios
Curl femoral deslizando|femoral, glúteo|||c|Boca arriba, talones sobre una toalla en suelo liso;Cadera alta mientras estiras y recoges;Si cuesta, solo la bajada|leg curl, isquios
Curl nórdico|femoral|||c|De rodillas, tobillos bien sujetos;Déjate caer hacia delante frenando;Apoya las manos abajo y vuelve|nordic curl, isquios
Elevación de talones|gemelos|||c|De pie, en un escalón si puedes;Sube todo lo que puedas y aguanta;Baja despacio, por debajo del escalón|calf raise, gemelo, pantorrilla
Elevación de talones a una pierna|gemelos|||cl|Sujétate a la pared;Sube todo lo que puedas;Baja despacio|calf raise, gemelo, pantorrilla
Elevación de talones con mancuernas|gemelos|m|||Una mancuerna en cada mano;Sube y aguanta un segundo;Baja despacio|calf raise, gemelo, pantorrilla
Elevación de talones con barra|gemelos|b|0281||Barra sobre el trapecio;Mejor con las puntas en un escalón bajo;Sin doblar las rodillas|calf raise, gemelo, pantorrilla
Elevación de talones sentado con barra|gemelos|b a|0272||Sentado, barra sobre los muslos con una toalla;Puntas en un escalón;Arriba, aguanta un segundo|calf raise, soleo, pantorrilla
Elevación de talones sentado con mancuerna|gemelos|m a|0276|l|Sentado, mancuerna sobre el muslo;Punta del pie en un escalón;Baja despacio|calf raise, soleo, pantorrilla
Elevación de talones con banda|gemelos|g|0274|c|Pisa la banda y sujétala arriba;Sube todo lo que puedas;Baja despacio|calf raise, goma, pantorrilla
Sentadilla y press con mancuernas|cuerpo entero|m|||Mancuernas en los hombros;Sube de la sentadilla y empuja de un tirón;Cansa mucho: empieza con poco|thruster
Sentadilla y press con barra|cuerpo entero|b|||Barra en la clavícula;Sube de la sentadilla y empuja de un tirón;Cansa mucho: empieza con poco|thruster
Burpees|cuerpo entero, corazón|||c|Manos al suelo, pies atrás, vuelve y salta;Sin salto es más fácil;Ritmo que puedas mantener|cardio
Saltos de tijera|cuerpo entero, corazón|||cs|Abre brazos y piernas a la vez;Cae suave, con las puntas;Bueno para entrar en calor|jumping jacks, cardio
Rodillas arriba|pierna, corazón|||cs|Corre en el sitio subiendo las rodillas;Apoya con la punta del pie;Espalda recta|high knees, cardio, skipping`,
Cadera: `
Puente de glúteo|glúteo||0109|c|Boca arriba, talones cerca del cuerpo;Sube la cadera apretando los glúteos;No arquees la espalda|glute bridge, hip
Puente de glúteo a una pierna|glúteo|||cl|Una pierna estirada en el aire;Que la cadera no se incline;Aguanta un segundo arriba|glute bridge
Puente de glúteo con barra|glúteo|b|||En el suelo, barra sobre la cadera con una toalla;Empuja con los talones;Aguanta un segundo arriba|glute bridge
Empuje de cadera con mancuerna|glúteo|m a|||Espalda alta en el banco, mancuerna sobre la cadera;Espinillas rectas arriba;Barbilla algo metida|hip thrust
Empuje de cadera a una pierna|glúteo|a||cl|Espalda alta en el banco;Sube con una sola pierna;Cadera recta|hip thrust
Patada de glúteo|glúteo|||cl|A cuatro patas, empuja el talón hacia el techo;Rodilla doblada;Sin arquear la espalda|kickback, cuadrupedia
Abrir la pierna tumbado|glúteo medio|||cl|De lado, piernas rectas;Sube la de arriba sin girar la cadera;Baja despacio|abduccion
Almeja con banda|glúteo medio|g||cl|De lado, rodillas dobladas, banda sobre ellas;Abre la rodilla sin mover la cadera;Aguanta un segundo|clamshell, abduccion, goma
Pasos laterales con banda|glúteo medio|g||c|Banda por encima de las rodillas;Media sentadilla y pasos cortos a un lado;No juntes los pies del todo|abduccion, goma
Balanceo con mancuerna|glúteo, femoral, corazón|m|||Agarra la mancuerna con las dos manos;El impulso sale de la cadera, no de los brazos;Espalda recta|swing, kettlebell, pesa rusa`,
Core: `
Plancha lateral|costado||0113|csl|Apoyado en un antebrazo, codo bajo el hombro;Cadera alta, cuerpo recto;Si cuesta, apoya la rodilla|side plank, oblicuos
Plancha tocando los hombros|abdomen, hombro|||c|En posición de flexión, pies algo abiertos;Toca un hombro y luego el otro;Que la cadera no se mueva|shoulder taps
Plancha de oso|abdomen|||cs|A cuatro patas, rodillas a un palmo del suelo;Espalda plana como una mesa;Respira|bear
Remo en plancha con mancuernas|abdomen, espalda|m|||Apoyado en las mancuernas, pies abiertos;Tira de una y luego de la otra;Cadera quieta|renegade row
Perro de caza|abdomen, lumbar|||c|A cuatro patas, estira brazo y pierna contrarios;Aguanta un segundo;Espalda quieta|bird dog, pajaro perro
Posición hueca|abdomen|||cs|Boca arriba, lumbar pegada al suelo;Sube un poco brazos y piernas;Si se despega la espalda, dobla las rodillas|hollow hold, barquito
Encogimientos abdominales|abdomen|||c|Rodillas dobladas, manos en las sienes;Sube solo los hombros;No tires del cuello|crunch, abdominales
Encogimientos con las piernas en el banco|abdomen|a|0291|c|Gemelos sobre el banco;Sube solo los hombros;Suelta el aire al subir|crunch, abdominales
Encogimientos cruzados|abdomen, costado||0289|c|Lleva un hombro hacia la rodilla contraria;Cambia de lado en cada una;No tires del cuello|crunch, oblicuos, abdominales
Encogimientos inversos|abdomen bajo||0287|c|Piernas arriba, sube la cadera del suelo;Sin impulso;Baja despacio|reverse crunch, abdominales
Bicicleta|abdomen, costado||0284|c|Codo hacia la rodilla contraria, alternando;La otra pierna, estirada sin tocar el suelo;Despacio|oblicuos, abdominales
Abdominales completos|abdomen|||c|Pies apoyados, sube hasta sentarte;Baja despacio, vértebra a vértebra;Si molesta la lumbar, haz encogimientos|sit up
Navaja|abdomen|||c|Sube a la vez brazos y piernas hasta tocarte los pies;Baja sin dejarte caer;Con las rodillas dobladas es más fácil|v up, abdominales
Elevación de piernas tumbado|abdomen bajo||0021|c|Boca arriba, manos bajo la cadera;Sube las piernas juntas y baja despacio;Para antes de que se arquee la espalda|leg raise
Elevación de rodillas colgado|abdomen bajo, agarre|d||c|Colgado de la barra, sin balancearte;Lleva las rodillas al pecho;Baja despacio|knee raise
Elevación de piernas colgado|abdomen bajo, agarre|d||c|Colgado, piernas casi rectas;Sube hasta la altura de la cadera o más;Sin impulso|leg raise
Escaladores|abdomen, corazón|||c|En posición de flexión, lleva una rodilla al pecho y luego la otra;Cadera baja;Ritmo constante|mountain climbers, cardio
Gusano|abdomen, cuerpo entero|||c|De pie, baja las manos y camina hasta la plancha;Vuelve andando con las manos;Rodillas dobladas si te tira detrás|inchworm
Giros rusos con mancuerna|costado|m|||Sentado, tronco algo atrás;Gira el pecho, no solo los brazos;Cuenta una por cada lado|russian twist, oblicuos
Inclinación lateral con mancuerna|costado|m|0294|l|Una sola mancuerna, a un lado;Dóblate recto hacia ese lado y vuelve;Sin girar ni echarte adelante|side bend, oblicuos
Rueda con barra|abdomen|b|0286|c|De rodillas, barra con discos en las manos;Rueda hacia delante sin hundir la espalda;Empieza con recorridos cortos|ab wheel, rollout
Paseo del granjero con mancuernas|agarre, core|m||s|Mancuernas pesadas, hombros atrás;Pasos cortos y cuerpo recto;Mejor pararte que soltarlas|farmer walk
Press Pallof con banda|abdomen, costado|g||cl|Banda sujeta a un lado, manos al pecho;Estira los brazos sin dejar que te gire;Aguanta dos segundos|antirotacion, goma
Leñador con banda|costado|g||cl|Banda sujeta arriba, a un lado;Llévala en diagonal hacia la cadera contraria;Gira con el cuerpo entero|woodchopper, goma
Levantada turca con mancuerna|cuerpo entero, hombro|m||l|Brazo recto hacia el techo todo el rato, mírala;Pasa a sentado, a la rodilla y a de pie;Apréndela primero sin peso|turkish get up`,
};
// Los de siempre viven en ejercicios.js: aquí solo lo que les falta para buscarlos.
const SERIE = { Dominadas: "espalda, bíceps|d|pull up", "Remo mancuerna": "espalda|m a|row, remo a una mano", "Press mancuernas": "pecho, tríceps|m a|bench press, press banca con mancuernas", "Aperturas mancuerna": "pecho|m a|fly", "Press militar": "hombro, tríceps|m|overhead press, press de hombros", "Elevaciones laterales": "hombro lateral|m|lateral raise",
  "Sentadilla mancuernas": "cuádriceps, glúteo|m|squat", "Sentadilla búlgara": "cuádriceps, glúteo|m a|bulgarian split squat", Zancadas: "cuádriceps, glúteo|m|lunge, estocada, desplante", "Peso muerto rumano": "femoral, glúteo|b|romanian deadlift, rdl, isquios", "Hip Thrust": "glúteo|b a|empuje de cadera", Plancha: "abdomen||plank", "Dead Bug": "abdomen||bicho muerto", "Curl mancuernas": "bíceps|m|biceps curl",
  "Press francés": "tríceps|m a|skull crusher, extension", "Dominadas fáciles": "espalda|d|pull up", "Press banca": "pecho, tríceps|b a|bench press", "Press inclinado mancuernas": "pecho alto|m a|incline bench press", "Pullover mancuerna": "espalda, pecho|m a|", "Remo con barra": "espalda|b|bent over row", "Sentadilla copa": "cuádriceps, glúteo|m|goblet squat" };
const MAT = { m: "mancuernas", b: "barra", a: "banco", d: "dominadas", g: "bandas", p: "paralelas" }, mat = (s) => s.split(" ").filter(Boolean).map((k) => MAT[k]);

export const CATALOGO = [
  ...EXERCISE_LIBRARY.map((e) => { const [y, q, alias] = SERIE[e.name].split("|"); return { ...e, y, eq: mat(q), alias, serie: true }; }),
  ...Object.entries(T).flatMap(([muscle, t]) => t.trim().split("\n").map((l) => {
    const [name, y, q, f, x, cues, alias] = l.split("|");
    return { name, muscle, y, eq: mat(q), cues: cues.split(";"), alias, ...(f ? { f } : {}), ...(x.includes("c") ? { bw: true } : {}), ...(x.includes("l") ? { lado: true } : {}) };
  })),
];
ponCatalogo(CATALOGO);
