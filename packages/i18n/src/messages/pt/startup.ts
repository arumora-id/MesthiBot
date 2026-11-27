import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/startup";

export const messages = {
  "startup.failedTitle": "O MesthiBot não conseguiu iniciar",
  "startup.failedBody":
    "{message}\n\nSeus dados locais não foram redefinidos nem sobrescritos. Consulte o guia de solução de problemas para ver os passos de recuperação.",
  "startup.archiveChangedTitle": "Arquivos do MesthiBot foram alterados",
  "startup.archiveChangedBody":
    "Outro programa alterou o arquivo app.asar do MesthiBot. O MesthiBot funciona agora, mas não vai abrir depois que você fechá-lo.\n\nPara reparar, instale o MesthiBot novamente. Seus dados locais são mantidos.",
  "startup.archiveChangedDownload": "Baixar MesthiBot",
  "startup.filesDamagedBody":
    "Alguns arquivos do MesthiBot estão danificados ou faltando.\n\nPara reparar, instale o MesthiBot novamente. Seus dados locais são mantidos.",
  "startup.newerDataUpdatingTitle": "Atualizando o MesthiBot",
  "startup.newerDataUpdatingBody":
    "Uma versão mais recente do MesthiBot salvou seus dados. O MesthiBot instala a versão mais recente e depois abre de novo.\n\nSeus dados locais não foram redefinidos nem substituídos.",
  "startup.newerDataTitle": "Instale o MesthiBot mais recente",
  "startup.newerDataBody":
    "Uma versão mais recente do MesthiBot salvou seus dados, e esta versão ({version}) não consegue abri-los. Instale a versão mais recente para abrir seus dados.\n\nSeus dados locais não foram redefinidos nem substituídos.",
  "startup.newerDataDownload": "Baixar MesthiBot",
  "startup.newerDataGuide": "Abrir guia",
  "startup.newerDataQuit": "Sair",
  "startup.newerDataLoopTitle": "A versão mais recente do MesthiBot não abriu",
  "startup.newerDataLoopBody":
    "Uma versão mais recente do MesthiBot salvou seus dados, e esta versão ({version}) não consegue abri-los. O MesthiBot {loopVersion} parou antes de abrir várias vezes seguidas, então ele não será instalado de novo.\n\nInstale uma versão mais recente que a {loopVersion} quando houver uma disponível. Para obter ajuda, abra o guia.\n\nSeus dados locais não foram redefinidos nem substituídos.",
  "startup.newerDataReleases": "Ver versões",
  "startup.recoveryWindowTitle": "Recuperação do MesthiBot",
  "startup.recoveryTitle": "O MesthiBot não abriu",
  "startup.recoveryBody": {
    one: "O MesthiBot {version} parou antes de abrir, {count} vez seguida. Seus dados locais não foram redefinidos nem substituídos.",
    other:
      "O MesthiBot {version} parou antes de abrir, {count} vezes seguidas. Seus dados locais não foram redefinidos nem substituídos.",
  },
  "startup.recoveryHint":
    "Tente novamente ou instale a última versão que abriu. Para obter ajuda, exporte o diagnóstico e envie o arquivo com seu relato.",
  "startup.recoveryHintLatest":
    "O MesthiBot não encontrou uma versão anterior que consiga abrir seus dados. Tente novamente ou instale a versão mais recente. Para obter ajuda, exporte o diagnóstico e envie o arquivo com seu relato.",
  "startup.recoveryRetry": "Tentar de novo",
  "startup.recoveryPreviousVersion": "Baixar versão anterior",
  "startup.recoveryLatestVersion": "Baixar versão mais recente",
  "startup.recoveryExportDiagnostics": "Exportar diagnóstico",
  "startup.recoveryOpenDataFolder": "Abrir pasta de dados",
  "startup.recoveryQuit": "Sair",
  "startup.recoveryDiagnosticsSaved": "O arquivo de diagnóstico foi salvo.",
  "startup.recoveryActionFailed": "O MesthiBot não conseguiu fazer esta ação.",
} as const satisfies PartialTranslation<typeof source>;
