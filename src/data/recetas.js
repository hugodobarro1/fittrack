// Una ración base. `ing` = lo que se cocina en tanda (o el plato entero si no hay tanda).
// `dia` = lo que se hace en el momento: arroz, pasta y patata congelan mal.
// `tanda` = raciones que salen de una vez. `vispera` = algo que hay que dejar hecho la noche antes.
// `ancla` = sale todas las semanas. `rara` = existe para elegirla, pero no se propone sola.
// Las cantidades son una estimación hasta tener las medidas reales: se cambian desde cada plato.
export const SLOTS = ["Desayuno", "Comida", "Merienda", "Cena"];

export const RECETAS = {
  avenaPlatano: { n: "Avena fría con plátano", slot: "Desayuno", min: 5, vaso: true, tipo: [], vispera: "Deja la avena en la nevera", ing: { avena: 70, leche: 200, quesoBatido: 200, platano: 120, miel: 10 },
    pasos: ["La noche antes, mezcla la avena, la leche y el queso batido en un bote.", "Déjalo en la nevera: por la mañana está blandita.", "Añade el plátano y la miel al sacarla."] },
  avenaRojos: { n: "Avena fría con frutos rojos", slot: "Desayuno", min: 5, vaso: true, tipo: [], vispera: "Deja la avena en la nevera", ing: { avena: 70, leche: 200, quesoBatido: 200, frutosRojos: 100, almendras: 15, miel: 10 },
    pasos: ["La noche antes, mezcla la avena, la leche y el queso batido con los frutos rojos congelados.", "Déjalo en la nevera: se descongelan solos.", "Almendras por encima al sacarla."] },
  yogurBowl: { n: "Yogur con avena y fruta", slot: "Desayuno", min: 3, tipo: [], ing: { yogur: 200, quesoBatido: 150, avena: 50, manzana: 180, miel: 10 }, rara: true,
    pasos: ["Mezcla el yogur con el queso batido.", "Avena, manzana en trozos y miel por encima."] },
  tostadas: { n: "Tostada con huevo y tomate", slot: "Desayuno", min: 8, tipo: [], ing: { pan: 100, huevo: 110, tomate: 80, aceite: 10, naranja: 200 }, rara: true,
    pasos: ["Tuesta el pan y ralla el tomate encima.", "Haz los huevos a la plancha.", "Naranja aparte."] },

  bocataPavo: { n: "Bocadillo de pavo y queso", slot: "Merienda", min: 6, tipo: [], ing: { pan: 110, pavo: 90, queso: 30, tomate: 40, aceite: 5 },
    pasos: ["Pavo a la plancha, 2 minutos por lado.", "Monta el bocadillo con el queso y el tomate."] },
  batidoAvena: { n: "Batido de plátano y avena", slot: "Merienda", min: 3, vaso: true, tipo: ["frutos secos"], ing: { leche: 300, platano: 120, avena: 40, almendras: 20, quesoBatido: 100 },
    pasos: ["Todo a la batidora 40 segundos.", "Aguanta en la nevera del trabajo."] },
  quesoFruta: { n: "Queso batido, manzana y nueces", slot: "Merienda", min: 2, tipo: ["frutos secos"], ing: { quesoBatido: 250, manzana: 180, nueces: 30, miel: 15 },
    pasos: ["Todo al bol. Llévalo en un bote si estás fuera."] },
  bocataJamon: { n: "Bocadillo de jamón y tomate", slot: "Merienda", min: 4, tipo: [], ing: { pan: 120, jamon: 50, tomate: 50, aceite: 8 },
    pasos: ["Ralla el tomate en el pan con el aceite.", "Jamón encima."] },

  lentejas: { n: "Lentejas con chorizo", slot: "Comida", min: 50, tanda: 4, ancla: true, entreSemana: true, tipo: ["legumbre"], ing: { lentejas: 110, chorizo: 40, zanahoria: 80, tomateFrito: 80, aceite: 5 },
    pasos: ["Dora el chorizo en rodajas 2 minutos en la olla.", "Añade la zanahoria en rodajas y tu tomate frito, 3 minutos.", "Echa las lentejas, cubre con agua tres dedos y cuece 40 minutos a fuego suave.", "Reparte en raciones y deja templar antes de guardar."] },
  alubias: { n: "Alubias con chorizo", slot: "Comida", min: 90, tanda: 4, ancla: true, entreSemana: true, tipo: ["legumbre"], remojo: "Pon las alubias en remojo", ing: { alubias: 110, chorizo: 40, zanahoria: 80, tomateFrito: 80, aceite: 5 },
    pasos: ["Con las alubias en remojo desde la noche antes, escúrrelas.", "Dora el chorizo y añade la zanahoria y tu tomate frito.", "Añade las alubias, cubre de agua y cuece 90 minutos a fuego suave. En olla rápida, unos 25.", "Reparte en raciones y deja templar."] },
  bacalao: { n: "Guiso de bacalao con patatas", slot: "Comida", min: 40, ancla: true, tipo: ["pescado"], ing: { bacalao: 200, patata: 350, tomateFrito: 100, ajo: 5, aceite: 14 },
    pasos: ["Dora el ajo y rehoga la patata chascada 3 minutos.", "Añade tu tomate frito, cubre con agua y cuece 20 minutos.", "Mete el bacalao y deja 6 minutos sin que hierva fuerte."] },
  bolo: { n: "Pasta boloñesa", slot: "Comida", min: 40, tanda: 4, ancla: true, tipo: ["carne", "roja"], ing: { ternera: 130, tomateFrito: 120, zanahoria: 40, aceite: 5 }, dia: { pasta: 100, queso: 15 },
    pasos: ["Rehoga la zanahoria muy picada.", "Añade la carne y dórala bien.", "Echa tu tomate frito y deja 25 minutos a fuego suave.", "Guarda la salsa sola: la pasta se cuece el mismo día."] },
  albondigas: { n: "Albóndigas en salsa con arroz", slot: "Comida", min: 50, tanda: 4, tipo: ["carne", "roja"], ing: { ternera: 150, huevo: 14, pan: 15, tomateFrito: 120, cebolla: 30, aceite: 10 }, dia: { arroz: 80 },
    pasos: ["Mezcla la carne con el huevo y el pan mojado en leche. Haz bolas.", "Dóralas por fuera y sácalas.", "Pocha la cebolla muy picada y añade tu tomate frito.", "Mete las albóndigas y deja 20 minutos a fuego suave.", "Guarda sin arroz."] },
  carrilleras: { n: "Carrilleras guisadas con arroz", slot: "Comida", min: 150, tanda: 4, tipo: ["carne", "roja"], ing: { carrillera: 200, cebolla: 80, zanahoria: 60, tomateFrito: 50, ajo: 4, aceite: 10 }, dia: { arroz: 85 },
    pasos: ["Dora las carrilleras por todos los lados y sácalas.", "Pocha la cebolla, el ajo y la zanahoria muy picados.", "Añade tu tomate frito y un vaso de vino, y deja que se evapore 5 minutos.", "Vuelve la carne, cubre de agua y cuece 120 minutos. En olla rápida, unos 35.", "Tritura la salsa: la verdura desaparece."] },
  curry: { n: "Pollo al curry con arroz", slot: "Comida", min: 35, tanda: 6, tipo: ["carne", "legumbre"], ing: { pollo: 170, coco: 65, garbanzos: 40, cebolla: 30, tomateFrito: 30, aceite: 5 }, dia: { arroz: 80 },
    pasos: ["Dora el pollo en dados y resérvalo.", "Pocha la cebolla muy picada con el curry y tu tomate frito.", "Añade la leche de coco, los garbanzos y el pollo. 15 minutos a fuego suave.", "Guarda sin arroz: se hace el mismo día."] },
  arrozPollo: { n: "Arroz caldoso con pollo", slot: "Comida", min: 40, tipo: ["carne"], ing: { pollo: 180, arroz: 100, tomateFrito: 70, cebolla: 40, ajo: 4, aceite: 12 },
    pasos: ["Dora el pollo en trozos y sácalo.", "Pocha la cebolla y el ajo muy picados y añade tu tomate frito.", "Echa el arroz y el triple de agua o caldo. Cuece 17 minutos.", "Vuelve el pollo los últimos 5 minutos."] },
  pomodoro: { n: "Pasta al pomodoro con cherry", slot: "Comida", min: 20, tipo: [], ing: { pasta: 130, cherry: 200, cebolla: 40, queso: 45, ajo: 3, aceite: 12 },
    pasos: ["Pocha la cebolla muy picada con el ajo.", "Añade los cherry partidos y aplástalos según se ablandan, 10 minutos.", "Cuece la pasta y termínala en la salsa con el queso."] },

  filetesPollo: { n: "Pollo con revuelto de patata y huevo", slot: "Cena", min: 25, tipo: ["carne"], ing: { pollo: 160, patata: 250, huevo: 110, aceite: 10 },
    pasos: ["Patata en dados al microondas 6 minutos y luego a la sartén hasta que dore.", "Pollo a la plancha, 4 minutos por lado.", "Echa los huevos sobre la patata y cuaja a fuego suave."] },
  filetesTernera: { n: "Ternera con revuelto de patata y huevo", slot: "Cena", min: 25, tipo: ["carne", "roja"], ing: { filete: 150, patata: 250, huevo: 110, aceite: 10 },
    pasos: ["Patata en dados al microondas 6 minutos y luego a la sartén hasta que dore.", "Filete a la plancha, 2 minutos por lado.", "Echa los huevos sobre la patata y cuaja a fuego suave."] },
  pavoEnsalada: { n: "Pavo con patata y ensalada", slot: "Cena", min: 20, tipo: ["carne", "ensalada"], ing: { pavo: 200, patata: 280, tomate: 100, lechuga: 60, aceite: 13 },
    pasos: ["Patata al microondas 8 minutos y un toque de sartén.", "Pavo a la plancha, 3 minutos por lado.", "Ensalada de lechuga y tomate bien aliñada."] },
  salmonArroz: { n: "Salmón con arroz y ensalada", slot: "Cena", min: 20, tipo: ["pescado", "azul", "ensalada"], ing: { salmon: 170, arroz: 70, tomate: 100, lechuga: 60, aceite: 5 },
    pasos: ["Cuece el arroz.", "Salmón a la plancha, 4 minutos por el lado de la piel y 2 por el otro.", "Ensalada de lechuga y tomate."] },
  merluza: { n: "Merluza en salsa de tomate con patata", slot: "Cena", min: 25, tipo: ["pescado"], ing: { merluza: 220, patata: 280, tomateFrito: 90, aceite: 12 },
    pasos: ["Cuece la patata en rodajas 12 minutos.", "Calienta tu tomate frito y mete la merluza 6 minutos.", "Sirve sobre la patata."] },
  tortilla: { n: "Tortilla de queso y ensalada", slot: "Cena", min: 12, tipo: ["huevo", "ensalada"], ing: { huevo: 165, queso: 35, tomate: 120, lechuga: 60, pan: 80, aceite: 10 },
    pasos: ["Bate los huevos y cuájalos con el queso dentro.", "Ensalada de lechuga y tomate, y pan."] },
  pizza: { n: "Pizza casera", slot: "Cena", min: 40, tipo: ["pizza"], ing: { harina: 120, queso: 70, jamon: 40, tomateFrito: 60, aceite: 6 },
    pasos: ["Masa hecha con al menos 2 horas de antelación.", "Horno a tope, 250 °C.", "Hornea 8-10 minutos."] },

  // Una base, no un plato: llena el bote de tomate del que tiran casi todos los guisos.
  tomateFrito: { n: "Tu tomate frito", base: "tomateFrito", rinde: 1000, min: 50, tipo: [], ing: { triturado: 1000, cebolla: 250, ajo: 20, aceite: 30 },
    pasos: ["Pocha la cebolla y el ajo muy picados 12 minutos.", "Añade el tomate triturado y una pizca de sal.", "Fuego suave 35 minutos, moviendo de vez en cuando.", "Tritura si no quieres notar la cebolla. Guárdalo en botes: aguanta unos días en la nevera y meses en el congelador."] },
  cremaVerduras: { n: "Crema de verduras", base: "cremaVerduras", rinde: 1600, min: 35, tipo: [], ing: { calabacin: 800, zanahoria: 200, cebolla: 200, patata: 300, aceite: 30 },
    pasos: ["Rehoga la cebolla 5 minutos.", "Añade el resto en trozos y agua justa para cubrir.", "Cuece 20 minutos y tritura hasta que quede fina.", "Reparte en 4 botes de 400 g y congela los que no vayas a usar en 3 días."] },
};
