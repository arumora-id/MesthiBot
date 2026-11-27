import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/startup";

export const messages = {
  "startup.failedTitle": "MesthiBot no pudo iniciarse",
  "startup.failedBody":
    "{message}\n\nTus datos locales no se han restablecido ni sobrescrito. Consulta la guía de solución de problemas para recuperarlos.",
  "startup.archiveChangedTitle": "Se cambiaron archivos de MesthiBot",
  "startup.archiveChangedBody":
    "Otro programa cambió el archivo app.asar de MesthiBot. MesthiBot funciona ahora, pero no se abrirá después de cerrarlo.\n\nPara repararlo, vuelve a instalar MesthiBot. Tus datos locales se conservan.",
  "startup.archiveChangedDownload": "Descargar MesthiBot",
  "startup.filesDamagedBody":
    "Algunos archivos de MesthiBot están dañados o faltan.\n\nPara repararlo, vuelve a instalar MesthiBot. Tus datos locales se conservan.",
  "startup.newerDataUpdatingTitle": "Actualizando MesthiBot",
  "startup.newerDataUpdatingBody":
    "Una versión más reciente de MesthiBot guardó tus datos. MesthiBot instala la última versión y luego se abre de nuevo.\n\nTus datos locales no se restablecieron ni se sobrescribieron.",
  "startup.newerDataTitle": "Instala la última versión de MesthiBot",
  "startup.newerDataBody":
    "Una versión más reciente de MesthiBot guardó tus datos y esta versión ({version}) no puede abrirlos. Instala la última versión para abrir tus datos.\n\nTus datos locales no se restablecieron ni se sobrescribieron.",
  "startup.newerDataDownload": "Descargar MesthiBot",
  "startup.newerDataGuide": "Abrir guía",
  "startup.newerDataQuit": "Salir",
  "startup.newerDataLoopTitle": "La última versión de MesthiBot no se abrió",
  "startup.newerDataLoopBody":
    "Una versión más reciente de MesthiBot guardó tus datos y esta versión ({version}) no puede abrirlos. MesthiBot {loopVersion} se detuvo antes de abrirse varias veces seguidas, así que no se vuelve a instalar.\n\nInstala una versión más reciente que {loopVersion} cuando esté disponible. Para obtener ayuda, abre la guía.\n\nTus datos locales no se restablecieron ni se sobrescribieron.",
  "startup.newerDataReleases": "Ver versiones",
  "startup.recoveryWindowTitle": "Recuperación de MesthiBot",
  "startup.recoveryTitle": "MesthiBot no se abrió",
  "startup.recoveryBody": {
    one: "MesthiBot {version} se detuvo antes de abrirse, {count} vez seguida. Tus datos locales no se restablecieron ni se sobrescribieron.",
    other:
      "MesthiBot {version} se detuvo antes de abrirse, {count} veces seguidas. Tus datos locales no se restablecieron ni se sobrescribieron.",
  },
  "startup.recoveryHint":
    "Vuelve a intentarlo o instala la última versión que se abrió. Para obtener ayuda, exporta el diagnóstico y envía el archivo con tu informe.",
  "startup.recoveryHintLatest":
    "MesthiBot no encontró una versión anterior que pueda abrir tus datos. Vuelve a intentarlo o instala la última versión. Para obtener ayuda, exporta el diagnóstico y envía el archivo con tu informe.",
  "startup.recoveryRetry": "Reintentar",
  "startup.recoveryPreviousVersion": "Descargar versión anterior",
  "startup.recoveryLatestVersion": "Descargar última versión",
  "startup.recoveryExportDiagnostics": "Exportar diagnóstico",
  "startup.recoveryOpenDataFolder": "Abrir carpeta de datos",
  "startup.recoveryQuit": "Salir",
  "startup.recoveryDiagnosticsSaved": "El archivo de diagnóstico se guardó.",
  "startup.recoveryActionFailed": "MesthiBot no pudo realizar esta acción.",
} as const satisfies PartialTranslation<typeof source>;
