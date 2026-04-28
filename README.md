# 📈 Max Product Subarray

Proyecto que resuelve el problema clásico de programación dinámica: encontrar el subarray contiguo dentro de un arreglo de enteros que produce el mayor producto.

Se presentan 4 implementaciones en Java, desde la más básica hasta la más robusta, para comparar enfoques y estrategias.

## 📋 Descripción del problema

Dado un arreglo de enteros `nums`, retornar el producto máximo que se puede obtener de un subarray contiguo.

**Dificultad principal:** multiplicar dos negativos da positivo, por lo que un número muy negativo puede volverse el máximo más adelante. Además, un `0` reinicia la cadena de productos.

## 🗂️ Implementaciones

### 1. MaxProductSubarray — Casos de prueba fijos
Usa la estrategia clásica de variables dobles (`maxProd` y `minProd`). Los casos de prueba están escritos directamente en el código.

**¿Cómo funciona?**
En cada iteración se calculan simultáneamente el producto máximo y mínimo, porque un número negativo puede convertir el mínimo en el nuevo máximo.

| Variable | Descripción |
| --- | --- |
| `maxProd` | Mayor producto hasta el elemento actual |
| `minProd` | Menor producto hasta el elemento actual |
| `result` | Mejor resultado global encontrado |

```java
public static int maxProduct(int[] nums) {
    int maxProd = nums[0];
    int minProd = nums[0];
    int result  = nums[0];

    for (int i = 1; i < nums.length; i++) {
        int num     = nums[i];
        int tempMax = maxProd;

        maxProd = Math.max(num, Math.max(tempMax * num, minProd * num));
        minProd = Math.min(num, Math.min(tempMax * num, minProd * num));
        result  = Math.max(result, maxProd);
    }
    return result;
}
```

**Casos de prueba incluidos:**

| Input | Output | Subarray ganador |
| --- | --- | --- |
| `[2, 3, -2, 4]` | `6` | `[2, 3]` |
| `[-2, 0, -1]` | `0` | `[0]` |
| `[2, 3, 0, -3, -3, 0, -2, 4]` | `9` | `[-3, -3]` |
| `[-2, 3, -4]` | `24` | `[-2, 3, -4]` |
| `[0, 2]` | `2` | `[2]` |

### 2. MaxProductSubarrayScanner — Entrada por teclado
Misma lógica de `maxProd` / `minProd`, pero el usuario ingresa los datos en tiempo real. Incluye validación de entradas para evitar crashes por datos inválidos.

**Flujo del programa:**
```text
--- Algoritmo de Subarreglo con Producto Máximo ---
Ingrese la cantidad de elementos en el arreglo: 4
Ingrese los 4 elementos:
Elemento [0]: 2
Elemento [1]: 3
Elemento [2]: -2
Elemento [3]: 4

El producto máximo contiguo es: 6
```

**Características destacadas:**
- Valida que la cantidad de elementos sea un entero positivo.
- Valida cada elemento ingresado individualmente.
- Descarta entradas incorrectas con `scanner.next()` y pide reingresar.
- Cierra el `Scanner` correctamente al finalizar.

### 3. Solution — Doble recorrido con double
Enfoque alternativo usando doble recorrido simultáneo: un puntero avanza de izquierda a derecha y otro de derecha a izquierda. Usa `double` para evitar Integer Overflow en arreglos grandes.

**¿Por qué funciona?**
Recorrer en ambas direcciones garantiza que los subarreglos con número par de negativos sean detectados desde alguno de los dos extremos, sin necesidad de mantener `minProd`.

```java
for (int i = 0; i < n; i++) {
    if (leftToRight == 0) leftToRight = 1;
    if (rightToLeft == 0) rightToLeft = 1;

    leftToRight *= nums[i];
    rightToLeft *= nums[n - 1 - i];

    maxProd = Math.max(maxProd, Math.max(leftToRight, rightToLeft));
}
```

**Casos de prueba incluidos:**

| Input | Output | Razón |
| --- | --- | --- |
| `[2, 3, -2, 4]` | `6` | `[2, 3]` |
| `[-2, 0, -1]` | `0` | El `0` corta la cadena |
| `[-2, 3, -4]` | `24` | Todo el arreglo |

### 4. SolutionScanner — Doble recorrido + entrada por teclado
Combina el algoritmo de doble recorrido con `double` de `Solution` y la entrada interactiva por teclado. Es la implementación más completa del proyecto.

**Flujo del programa:**
```text
--- Algoritmo O(N) para Subarreglo con Producto Máximo ---
Ingrese el tamaño del arreglo: 3
Ingrese los 3 elementos por teclado (separados por un enter o espacio):
-2
3
-4

El producto máximo contiguo es: 24
```

## 🔍 Comparativa de implementaciones

| Clase | Entrada | Algoritmo | Overflow Safe |
| --- | --- | --- | --- |
| `MaxProductSubarray` | Fija en código | `maxProd` / `minProd` | ❌ (int) |
| `MaxProductSubarrayScanner` | Teclado | `maxProd` / `minProd` | ❌ (int) |
| `Solution` | Fija en código | Doble recorrido | ✅ (double) |
| `SolutionScanner` | Teclado | Doble recorrido | ✅ (double) |

## ⏱️ Complejidad

Todas las implementaciones comparten la misma complejidad:

| Complejidad | Detalle |
| --- | --- |
| **Tiempo** | `O(n)` — un único recorrido del arreglo |
| **Espacio** | `O(1)` — solo variables auxiliares |

## 🚀 Cómo ejecutar

```bash
# Compilar cualquier archivo
javac MaxProductSubarray.java
javac MaxProductSubarrayScanner.java
javac Solution.java
javac SolutionScanner.java

# Ejecutar versiones con casos fijos
java MaxProductSubarray
java Solution

# Ejecutar versiones interactivas
java MaxProductSubarrayScanner
java SolutionScanner
```

## 📁 Estructura del proyecto

```text
CODIGO QUE EXPONER/
├── src/
│   ├── MaxProductSubarray.java        # Casos fijos — maxProd/minProd
│   ├── MaxProductSubarrayScanner.java # Teclado — maxProd/minProd
│   ├── Solution.java                  # Casos fijos — doble recorrido
│   └── SolutionScanner.java           # Teclado — doble recorrido
└── .gitignore
```
