// Qué series cuentan y para qué. `aprox` calienta, `baja` es seguir con menos peso sin descansar y `extra` es una de propina.
export const cuenta = (s) => !["aprox", "baja", "extra"].includes(s.t); // para decidir el peso del próximo día
export const puntua = (s) => s.t !== "aprox" && s.t !== "baja"; // para un récord, y para preguntar cuántas más salían
