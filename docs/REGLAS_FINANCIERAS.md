# FinEz — Motor financiero

Fuentes: enunciado oficial puntos 3–6 y Anexo A; informe FinEz secciones 4.5, 4.6, 5.2, 6.1, 6.3, 6.4. Las fórmulas siguientes reproducen el modelo académico; no constituyen una certificación de cumplimiento legal para créditos reales. Las decisiones provisionales se identifican expresamente.

## 1. Convenciones
- Año comercial 360, mes comercial 30. Tasas expresadas internamente como fracciones (24% = 0.24); guardar tipo nominal/efectiva, periodo, frecuencia de capitalización y valor original, además de equivalencias. No redondear anticipadamente tasas ni resultados intermedios. Mostrar tasas con ≥7 decimales; usar Decimal.js con precisión de trabajo suficiente (p. ej. 40 dígitos).
- Moneda por cliente (PEN/USD u opciones explícitamente admitidas); no sumar monedas distintas. Usar numeric en PostgreSQL, transmitir montos decimales como strings. Redondear dinero a 2 decimales, HALF_UP como convención técnica propuesta. Ajustar última cuota para cerrar saldo a cero y mantener identidades contables.
- Fechas de calendario y horas del corte en America/Lima; guardar timestamps con zona, fechas de vencimiento como date. No usar UTC para determinar día local de compra.
- Convención provisional de días: 30E/360, d = 360*(Y2-Y1)+30*(M2-M1)+min(D2,30)-min(D1,30), para intervalos comerciales; evaluar específicamente febrero y fin de mes. El enunciado no especifica variante de 30/360; documentar elección. Vencimientos mensuales en día pactado, limitado al último día del mes, no sumar 30 días reales. No mover automáticamente por feriados. No usar fechas anteriores al inicio.

## 2. Ciclo
Para la fecha/hora de compra, construir corte del mes en día/hora del cliente. Si compra <= corte (igualdad incluida como convención provisional), pertenece a ese ciclo; si posterior, al siguiente. Pago base es el día pactado del mismo mes si es posterior al corte; de lo contrario, del mes siguiente (si mismo día, exigir que pago sea al final del día y corte anterior o tratar como mes siguiente: para MVP se propone exigir día de pago diferente del día de corte). Limitar días inexistentes al último día del mes y verificar casos de coincidencia por febrero. Pago único vence en pago base; cuotas tienen gracia hasta pago base y primera cuota en el día pactado del mes siguiente. Para generar listados de cuotas usar sus vencimientos, no únicamente el ciclo de compra.

## 3. Tasas
Para tasa nominal anual j capitalizada m veces al año: TEA = (1+j/m)^m - 1. Para nominal de otro periodo de L días y capitalización cada c días: tasa de capitalización = j_periodo/(L/c), TEA = (1+j_periodo/(L/c))^(360/c)-1. Validar frecuencia y periodo compatibles; restringir a periodos definidos (día 1, mes 30, bimestre 60, trimestre 90, semestre 180, año 360) y capitalización no mayor al periodo nominal.

Para tasa efectiva de L días: TEA = (1+i_L)^(360/L)-1. TED = (1+TEA)^(1/360)-1; TEM = (1+TEA)^(30/360)-1. Calcular compensatoria y moratoria por separado. Aceptar cero; rechazar negativas o inválidas. La validación del tope fue solicitada en la retroalimentación del profesor. El diseño la parametriza en `rate_cap` por moneda/vigencia y conserva el tope validado en condiciones y ventas; véase BASE_DATOS.md. Las tasas máximas mencionadas por el informe no son valores vigentes verificados aquí: utilizar fuentes oficiales verificadas por el grupo, sin hardcodear los casos de prueba como actuales. La validación se implementó en el backend transaccional, pendiente de desplegar. No mostrar TCEA si no se ha implementado y validado su cálculo.

## 4. Principal según el informe actualizado (4)
El informe adjunto (4), §6.1, fija expresamente el precio contado como base. P = suma de los importes de línea al contado − inicial. Cada línea se registra a centavos antes de sumar; se preservan precio contado, lista y aplicado en el contrato. Lista no sustituye a contado ni se suma como otro interés. Cantidad positiva, inicial no negativa y menor que el total; el principal debe ser positivo. Esta regla reemplaza la antigua elección provisional de lista; los casos A/B también se actualizaron a 480 y 230.

## 5. Pago único
P principal; d días entre compra y pago base. M=P*(1+TED_comp)^d; IC=M-P. Una obligación con capital P, interés IC y vencimiento base. Redondear los valores monetarios persistidos de modo que total = capital + interés.

## 6. Cuotas francesas
Gracia g = días entre compra y pago base. Pg=P*(1+TED_comp)^g. Interés gracia = Pg-P; no cobrarlo aparte una segunda vez. Para n cuotas vencidas, A=Pg*TEM/(1-(1+TEM)^(-n)); si TEM=0, A=Pg/n. Para t=1..n: B0=Pg; I_t=B_(t-1)*TEM; amort_t=A-I_t; B_t=B_(t-1)-amort_t. Vencimientos mensuales a partir del mes posterior al pago base.

Política de persistencia propuesta: Pg redondeado a centavos para cronograma contractual, cuota A redondeada; por fila redondear interés, obtener amortización por diferencia, saldo final por resta; última cuota = saldo inicial + interés, amortización = saldo inicial. Guardar principal original, interés gracia, Pg y filas; conservar la simulación de precisión alta para auditoría. Documentar diferencias de centavos con cálculo sin redondeos intermedios. Validar n entero positivo <= máximo autorizado. No capitalizar mora automáticamente.

## 7. Límite
Disponible = límite - capital comprometido pendiente. Según ejemplo §6.4, en cuotas incluye Pg (gracia capitalizada); en pago único solo P. Interés ordinario futuro y mora no reducen el cupo; al cobrar se libera solo la amortización de capital aplicada. Esta convención concuerda con ejemplos, aunque §6.3.9 usa el nombre ambiguo totalamount. Bloquear si principal comprometido nuevo supera disponible; validar y bloquear concurrencia en transacción de DB. No restar dos veces la inicial ni liberar importe total pagado. El saldo puede ser negativo si se reduce un límite ya utilizado; no aprobar créditos nuevos en ese caso.

## 8. Listado al corte y mora
Generar por cliente/ciclo en el momento de corte; incluir obligaciones del ciclo pendientes en ese instante (pago único y cuotas programadas), ordenadas por fecha de compra y código. Guardar snapshot de capital, interés, vencimiento, tasas por obligación, fecha/hora de corte y fecha pactada. No incluir compras posteriores. Deudas anteriores: sección diferenciada, referencias a obligaciones originales, no duplicarlas en saldo ni contarlas dos veces. Listado al corte no se reescribe por cambios de tasas o pagos posteriores; vista de liquidación actualizada separada.

Por cada obligación vencida, Sv = importe exigible impago original que debió pagarse (capital + interés ordinario), dm = max(0, días comerciales entre vencimiento y fecha efectiva). Según §6.3.7 del informe: IM=Sv*((1+TED_mora)^dm-1); IC_atraso=Sv*((1+TED_comp)^dm-1). Total=Sv+IM+IC_atraso. Mostrar mora como concepto independiente. Calcular cada obligación según su vencimiento y tasas históricas. No aplicar días comunes a obligaciones distintas, ni usar total actualizado como base de una nueva evaluación. Sin atraso, ambos extras cero. Redondear conceptos y sumar. No considerar interés futuro no exigible como mora. El informe agrega compensatorio de atraso; el punto 6 del enunciado exige moratorio separado. Conservar ambos desglosados para el modelo académico.

## 9. Cobro y prelación
Pago ordinario de obligaciones del ciclo: debe coincidir con total exigible al día efectivo; rechazar parciales y excedentes (convención MVP). Si hay varios ciclos vencidos, liquidar el conjunto exigible más antiguo según política explícita; no fragmentar el total exigible de un mismo ciclo. Propuesta: exigir todas las obligaciones vencidas más las del ciclo seleccionado que correspondan a esa fecha; no forzar cuotas futuras. Aplicar globalmente primero mora, luego compensatorio (ordinario + atraso), por último capital; dentro de cada categoría ordenar por vencimiento y código. Guardar asignaciones por obligación y concepto, fecha y tasa usada; cerrar cuotas pagadas y liberar capital. Nunca duplicar cobros; impedir concurrencia y pagos retroactivos que contradigan operaciones ya cerradas. No implementar prepago en MVP; el informe lo menciona, así que declarar alcance reducido y revisar antes de uso comercial.

## 10. Pruebas de referencia
Los dos escenarios son del informe §6.4. Recalcular los valores, NO copiar cifras del PDF (presenta inconsistencias de base y redondeo/fórmula). Crear fixtures independientes de la base y del frontend. Los valores siguientes son aproximaciones bajo la convención provisional anterior, antes de ajustar centavos por fila; obtener aserciones exactas con la política acordada.

Caso A del informe (4): P=480 (contado 480, lista 500, inicial 0), TEA comp 24%, mora 12%, límite 1500, max 6 cuotas; compra 15/09/2026, corte 20/09 23:59, pago base 26/09, g=11; n=3; vencimientos 26/10, 26/11, 26/12; pago puntual primera cuota. Verificar Pg, cuota francesa, tabla, corte 20/10, cupo antes/después y saldo final 0. Resultado recalculado y probado: Pg=483.17; tres cuotas de 166.92; total 500.76; disponible tras primera cuota 1175.01.

Caso B del informe (4): P=230 (contado 230, lista 250), TNA comp 18% capitalización diaria, TEA mora 15%, límite 600; compra 02/08/2026, corte 15/08 23:59, pago pactado 25/08, d=23, pago efectivo 30/08, dm=5. TED comp=0.0005. Calcular TEA, interés ordinario, Sv, ambos intereses de atraso, total y distribución. Cupo inicial 600, tras venta 370, tras pago completo 600. Resultado recalculado: ordinario 2.66; compensatorio de atraso 0.58; mora 0.45; pago 233.69.

Pruebas adicionales: tasa cero, cambio de periodo/capitalización, compra exacta a corte y posterior, diciembre/enero y febrero, cantidad y cuota inválidas, límite exacto/superado (incluida gracia), cambio de tasa sin afectar contrato, cronograma suma capital y saldo 0, varias compras mismo corte ordenadas, varios vencimientos distintos, mora cero y positiva, rechazo pago parcial, doble pago y corte idempotente. Invariantes: capital + intereses = cuota; sum amortizaciones = Pg; total pago = suma asignaciones; disponible no aumenta por interés pagado.


## 11. Implementación y convenciones de esta revisión

Informe (4): días de corte/pago 1–30, distintos; plazo máximo 36. Se mantiene 30E/360 y HALF_UP. Backend en funciones PostgreSQL numeric, con potencias a 50 decimales de trabajo; Decimal.js a 40 en validación/preview. El servidor de DB recalcula y bloquea la ficha del cliente antes de verificar cupo o registrar cobros. Se liquidan todas las obligaciones con vencimiento hasta la fecha efectiva, sin forzar futuras. Condiciones, contratos y snapshots permanecen históricos; modificar calendario con obligaciones pendientes o un corte mensual cerrado se rechaza.

Migraciones, contrato API, dos escenarios y despliegue: [BACKEND_FINANCIERO.md](BACKEND_FINANCIERO.md). El código local está probado; no se afirma su despliegue remoto. Prepago sigue fuera del MVP, aunque el informe lo menciona.
