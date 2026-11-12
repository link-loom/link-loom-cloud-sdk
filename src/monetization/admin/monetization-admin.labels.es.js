const ES_HELP = {
  product:
    "Una de las plataformas por las que cobras. Los planes, las funciones y el consumo pertenecen a un solo producto, así los precios de uno nunca se mezclan con los de otro.",
  productSlug:
    "El nombre permanente que usan los programas y las páginas para este producto. Cambiarlo rompería todo lo que ya apunta a él.",
  aliases:
    'Otras formas de escribir ESTE MISMO producto que el código anterior ya usa, como "campus" para "mi-campus". Permiten que cada página antigua migre a su ritmo. Dos productos distintos nunca comparten uno.',
  productTags:
    "Etiquetas sobre las que otros planes pueden construir. Un plan paquete puede incluir todos los planes de todos los productos con una etiqueta: al etiquetar un producto nuevo entra al paquete sin otro cambio.",
  defaultPolicy:
    'Qué pasa cuando llega consumo de alguien sin plan. "Rechazar" lo devuelve. "Permitir y registrar" lo deja pasar y lo cuenta: la forma segura de activar la medición sobre un producto que ya se usa. "Suscribir al plan por defecto" lo pone en el plan que elijas abajo la primera vez que aparece.',
  defaultPlan:
    "El plan en el que queda alguien que llega sin uno. Sirve cualquier plan con una versión a la venta: uno gratuito, una prueba, un paquete inicial.",
  operatingOrganization:
    "La organización que opera este producto. Las suscripciones que se entregan solas le pertenecen, así su consola y sus reportes de consumo las ven.",
  issuerProfile:
    "Quién vende: el nombre legal, la dirección y los identificadores fiscales que se imprimen como emisor en cada factura de este producto, más el prefijo de numeración.",
  collectionPolicy:
    "Cómo se cobran las facturas impagas. Son los términos con los que se vende cada plan de este producto, salvo que un plan los cambie. Los clientes conservan los términos con los que compraron.",
  paymentTerms: 'Días entre emitir una factura y cobrarla. 0 significa "vence hoy y se cobra hoy".',
  maxAttempts: "Cuántas veces se intenta un pago en total, contando el primer intento.",
  retryInterval: "Cuánto esperar después de un pago fallido antes de intentarlo otra vez.",
  responseTimeout: "Un intento que el proveedor de pagos no responde en este tiempo cuenta como fallido.",
  onExhausted:
    '"Suspender la cuenta" bloquea la plataforma hasta que se pague la factura. "Pasar a otro plan" termina la suscripción y empieza el plan que elijas. "Mantener vencida" solo la marca.',
  meteringMode:
    'Qué pasa si el motor de precios no alcanza a responder a tiempo. "Flexible" deja pasar la operación, marcada, para que una caída aquí nunca detenga el producto. "Estricto" la rechaza: para lo que cuesta dinero real por operación.',
  unmappedTokens:
    "Nombres de producto que aún se usan en la plataforma y a los que ningún producto registrado responde. Mientras esta lista tenga entradas, alguna app nombra un producto que este registro no conoce.",
  feature:
    "Algo que un plan puede permitir, limitar o contar. Lo defines una vez aquí y cada plan solo completa su valor, lo que permite comparar los planes lado a lado.",
  metric:
    'La palabra exacta que envía un programa al reportar consumo, como "workflow.runs.monthly". Debe coincidir carácter por carácter en ambos lados. Cópiala de aquí, no la reescribas.',
  valueType:
    "Qué tipo de cosa es, decidido una sola vez al crearla. Define qué puede poner un plan en su casilla: un número, un sí o no, una opción o solo texto.",
  quotaScope:
    'De quién es el cupo. "Compartido por el suscriptor" es una bolsa para todo el cliente. "Por sujeto" le da a cada persona o cosa su propia cuenta, por ejemplo "100 consultas por usuario al día".',
  resetPeriod: 'Cuándo la cuenta vuelve a cero. "Nunca" es un tope fijo; mensual es un cupo que se renueva.',
  enforcement:
    "Qué pasa en el tope: detener, avisar pero permitir, solo contar o permitir y cobrar el excedente. Un plan puede cambiarlo por función.",
  displayTemplate:
    'Cómo un valor se vuelve la frase de la tarjeta de precios, por ejemplo "Hasta {value} {unit_plural} activos". Se redacta en el servidor para que todas las páginas lo digan igual.',
  displayOrder:
    "La posición de esta función en cada tarjeta del producto. Un solo orden para todos los planes, así las tarjetas quedan alineadas.",
  plan: "Algo en lo que un cliente puede estar: Gratis, Pro, Enterprise. El plan es el nombre y la imagen; lo que concede vive en sus versiones.",
  planSlug:
    'La clave permanente con la que las páginas dan estilo: una página muestra "enterprise" como banner ancho y "pro" como la tarjeta destacada. Es parte del contrato público.',
  planVersion:
    "Un conjunto fechado de precios y reglas. Un plan nunca se edita en sitio: redactas una versión nueva, la publicas y luego la pones a la venta. Así siempre sabes qué vendías en marzo.",
  versionDraft: "Es tuya para cambiar. Nadie puede verla ni comprarla todavía.",
  versionPublished: "Congelada. Ya no se puede editar, pero tampoco está a la venta.",
  versionActive: "La que la gente ve y compra hoy. Exactamente una por plan.",
  versionDeprecated: "Ya no se ofrece. Los clientes que la compraron conservan exactamente lo que compraron mientras sigan en ella.",
  rulesTheyKeep:
    "Las reglas que recibió un cliente el día que se suscribió quedan escritas en su suscripción. Cambiar el plan después nunca cambia lo que ya compró: moverlo siempre es un paso deliberado tuyo.",
  cardVariant:
    "Cómo se dibuja la tarjeta en la página de precios: una tarjeta estándar, la destacada o un banner ancho al final (el tratamiento habitual de Enterprise).",
  highlight: 'El tratamiento "Más popular": una tarjeta teñida con una etiqueta. Se lee mejor con una sola por página.',
  excludedFeature:
    "Se muestra en la tarjeta tachada, para que la gente vea lo que le daría un plan superior. Es distinto de ocultarla, que la deja fuera de la tarjeta por completo.",
  hiddenFeature: "No aparece en la tarjeta de este plan. Úsalo cuando mencionar la función no tiene sentido en este nivel.",
  unlimitedValue:
    "Sin ningún tope. Es distinto de una casilla vacía, que significa que aún no lo decidiste, y nada sin decidir se puede publicar.",
  composition:
    'Lo que este plan hereda de otros planes. Un paquete puede decir "todo lo que da Pro, pero el doble de ejecuciones" sin repetir Pro y sin separarse de él cuando Pro cambia.',
  includePlan: "Hereda todo lo que concede un plan específico y luego ajústalo abajo.",
  includeTag:
    "Hereda de TODOS los planes activos con una etiqueta. Un producto etiquetado después entra solo al paquete: así un paquete entre plataformas no es una lista fija.",
  precedence:
    "Cuando dos fuentes conceden la misma función, gana el número más alto. Los valores propios del plan siempre ganan sobre lo heredado.",
  versionBinding:
    '"Seguir la activa" sigue heredando lo que el plan de origen vende hoy. "Fijar" lo congela en una versión específica. En ambos casos los clientes actuales conservan lo que compraron.',
  overrides:
    'Ajustes a lo que aporta una fuente: reemplazar un valor, multiplicarlo (×2 para "el doble de lo que da Pro"), quitarle el tope, mostrarlo tachado o descartarlo.',
  amountMinor:
    "El precio como número entero en la unidad más pequeña de la moneda: una moneda sin decimales cuenta unidades enteras y otra con centavos cuenta centavos. Solo enteros, así el dinero nunca sufre errores de redondeo.",
  perMonthFigure:
    "La cifra mensual que anuncia un plan anual. Se guarda, no se calcula: el redondeo de un descuento es una decisión de precio, no aritmética.",
  discountBadge:
    'La etiqueta "-15%" del selector de ciclo. Solo se muestra; al publicar te avisa si no coincide con las cifras guardadas, pero las cifras guardadas siempre mandan.',
  overagePrice:
    "Lo que cuesta el consumo por encima del cupo, en la moneda del plan y su unidad menor, por bloque; por ejemplo 500 por cada 100 ejecuciones. Un bloque incompleto se cobra entero. Vacío significa que el excedente nunca se cobra.",
  currency: "La moneda en la que se cobran todos los precios de esta versión. Una versión, una moneda.",
  priceSuffix: 'Las palabras después del número, por idioma; por ejemplo "al mes (facturado al año)".',
  subscription: "Un cliente en un plan, con las reglas que recibió ese día.",
  subjectIdentity:
    "A quién pertenece la suscripción: una identidad de Veripass, que puede ser una organización o una persona. Algunos productos facturan a una empresa y otros a una persona.",
  coveredProducts:
    "Todos los productos en los que esta suscripción concede algo, incluidos los que se alcanzan por herencia. Un paquete comprado en un producto puede autorizar consumo en otro.",
  behindVersions:
    "El plan tiene reglas más nuevas que las de este cliente. Es normal y seguro: conserva lo que compró hasta que lo muevas.",
  migrate:
    "Mueve a un cliente a las reglas más nuevas del plan. Primero muestra una vista previa y avisa si un cupo quedaría por debajo de lo que ya consumió; aplicarlo sin verlo es como nacen los tickets de soporte.",
  usageCounter:
    "La cuenta corriente de un cliente y una métrica en este periodo. La cuenta ES el cupo: en el límite el motor empieza a responder que no, y al cambiar el periodo empieza una cuenta nueva sola.",
  usedVsLimit: "Lo que han consumido frente a lo que permite su plan. La barra se vuelve ámbar cerca del tope y roja al pasarlo.",
  rejectedCount:
    "Cuánto se pidió y se rechazó. Un número que no deja de crecer es tu mejor señal de mejora de plan: alguien está tocando su tope.",
  invoices:
    "Todas las facturas de esta suscripción: la tarifa del plan de cada periodo más el consumo por encima del cupo. ¿Pagó fuera del proveedor de pagos? Márcala como pagada aquí.",
  markPaid:
    "Registra un pago recibido fuera del proveedor de pagos, por ejemplo una transferencia. El monto debe ser el saldo completo.",
  voidInvoice: "Anula una factura emitida por error. Conserva su número y queda en el historial, marcada como anulada.",
  usageTester:
    "Pregúntale al motor exactamente qué se le respondería hoy a un programa, sin contar nada. Lo que ves aquí es, carácter por carácter, lo que devuelve la API.",
};

const ES_INTRO = {
  plans: {
    title: "Planes",
    lead: "Aquello en lo que la gente puede estar. Cada plan tiene un nombre, una imagen y versiones con sus precios y reglas: editas un borrador, lo publicas y solo entonces lo pones a la venta.",
    example: "Por ejemplo: Gratis sin costo, Pro con un precio mensual y un plan paquete que hereda Pro duplicado.",
  },
  features: {
    title: "Catálogo de funciones",
    lead: "Todo lo que un plan puede permitir, limitar o contar, definido una vez por producto para que todos los planes describan lo mismo con las mismas palabras.",
    example: 'Por ejemplo: defines "ejecuciones de flujos al mes" una vez aquí; Gratis dice 2.000 y Pro dice 25.000.',
  },
  subscriptions: {
    title: "Suscripciones",
    lead: "Quién está en qué plan, con las reglas exactas que recibió al entrar. Cambiar un plan después nunca les afecta: mover a un cliente es siempre un paso deliberado tuyo, con vista previa.",
    example: "Por ejemplo: Acme sigue en Pro tal como se vendía en marzo, aunque Pro subió de precio en mayo.",
  },
  usage: {
    title: "Consumo",
    lead: "Lo que cada cliente ha consumido en este periodo, junto a lo que permite su plan. La cuenta es el cupo: al llegar al límite el motor empieza a decir que no, y un periodo nuevo empieza una cuenta nueva solo.",
    example: "Usa el probador de abajo para ver exactamente qué se le respondería hoy a un programa que reporta consumo.",
  },
  products: {
    title: "Productos",
    lead: "Las plataformas por las que cobras. Todo lo demás pertenece a una de ellas: abre un producto para gestionar sus planes, su catálogo de funciones y sus suscripciones en un solo lugar.",
    example:
      'Por ejemplo: Link Loom (el framework abierto) y Link Loom Cloud (la nube de pago) son dos productos distintos; las grafías antiguas como "llc" siguen como alias.',
  },
};

const ES_STUDIO_INTRO = {
  composer: {
    title: "Qué concede este plan",
    lead: "Cada función del producto, con la respuesta de este plan: un valor, ilimitado, tachado o fuera de la tarjeta. Los valores heredados muestran de dónde vienen.",
    example: 'Las filas marcadas "de Pro" son heredadas: cámbiala para darle a este plan su propia respuesta.',
  },
  composition: {
    title: "Qué hereda este plan",
    lead: "Un plan puede incluir otros planes, de este producto o de otro, y ajustar lo que hereda. Sus valores propios siempre ganan.",
    example: 'Por ejemplo: incluir Sommatic Pro con ejecuciones ×2, más todos los planes con la etiqueta "ecosystem-premium".',
  },
  pricing: {
    title: "Cuánto cuesta",
    lead: "Un precio por ciclo de facturación, guardado como enteros exactos. La cifra mensual del plan anual también se guarda, no se calcula, así el redondeo siempre es tuyo.",
    example: "Por ejemplo: 16 al mes y 13,60 al mes facturado al año, con la etiqueta -15%.",
  },
  preview: {
    title: "Lo que ve el cliente",
    lead: "Esta tarjeta la dibuja el mismo motor que dibuja la página pública de precios, así que no puede separarse de lo que recibirá el cliente.",
    example: "Guarda el borrador para actualizarla.",
  },
  versions: {
    title: "Versiones",
    lead: "Cada versión es un conjunto fechado de precios y reglas. Publicar congela un borrador; activar lo pone a la venta. Ninguna de las dos cambia lo que los clientes actuales ya compraron.",
    example: "Duplica la versión activa para empezar un borrador desde donde está.",
  },
};

export { ES_HELP, ES_INTRO, ES_STUDIO_INTRO };
