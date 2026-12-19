import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export const LANGS = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français' } as const
const THEMES = ['system', 'light', 'dark'] as const

export type Language = keyof typeof LANGS
export type Theme = (typeof THEMES)[number]
export type LangSetting = Language | 'auto'

const S: Record<Language, Record<string, string>> = {
  es: {
    title: '¿Qué quieres saber?', ask: 'Pregunta lo que sea…', followup: 'Solicitar seguimiento', askAria: 'Pregunta',
    add: 'Añadir', search: 'Búsqueda', computer: 'Computer', model: 'Modelo', dictate: 'Dictar', send: 'Enviar', inPro: 'Incluido en Pro',
    newChat: 'Nuevo chat', find: 'Buscar', loading: 'Cargando…', chats: 'Chats', searchChats: 'Buscar chats', hideSide: 'Ocultar barra lateral', showSide: 'Mostrar barra lateral',
    searchPh: 'Buscar…', noChats: 'No hay chats recientes', noResults: 'Sin resultados', del: 'Eliminar', thinking: 'Pensando…',
    done: 'Finalizado', copy: 'Copiar', readAloud: 'Leer en voz alta', regen: 'Regenerar', like: 'Me gusta', dislike: 'No me gusta', branch: 'Ramificar', more: 'Más', sources: '10 fuentes',
    upgradeBtn: 'Mejorar', allSettings: 'Todos los ajustes', upgradePlan: 'Actualizar plan', incognito: 'Incógnito', appearance: 'Apariencia',
    language: 'Idioma', help: 'Ayuda', installApps: 'Instalar apps', logout: 'Cerrar sesión', system: 'Sistema', light: 'Claro', dark: 'Oscuro',
    default: 'Predeterminado', back: 'Atrás',
    planFree: 'Plan Free', planUpgrade: 'Mejorar plan',
    modelsTitle: 'Modelos y proveedores', modelsDescription: 'Conecta tus servicios o ejecuta modelos en este dispositivo.', close: 'Cerrar',
    yourModels: 'Tus modelos', availableProviders: 'Añadir proveedor', defaultModel: 'Respuestas integradas', connectProvider: 'Conectar proveedor',
    noModels: 'Todavía no has conectado ningún modelo.', connectionName: 'Nombre visible', modelId: 'ID del modelo', apiUrl: 'URL de la API', apiKey: 'Clave de API',
    required: 'Obligatorio', optional: 'Opcional', apiKeyKeep: 'Déjala vacía para conservar la clave guardada', testConnection: 'Probar conexión', testing: 'Probando…',
    saveConnection: 'Guardar conexión', editConnection: 'Editar conexión', deleteConnectionConfirm: '¿Eliminar esta conexión? La clave guardada también se eliminará.', testOk: 'Conexión correcta.',
    encryptedKeyNote: 'Tu clave se cifra antes de guardarse y nunca vuelve al navegador.', localNote: 'Se conecta desde este navegador. El servicio debe estar activo y permitir solicitudes locales.',
    customNote: 'Para cualquier API compatible con OpenAI Chat Completions. Las direcciones localhost se abren desde este navegador.',
    transformersNote: 'El modelo se descarga y ejecuta en este navegador. La primera carga puede tardar y ocupar bastante espacio.',
    providerKind_cloud: 'Proveedor en la nube', providerKind_local: 'Modelo local', providerKind_browser: 'En tu navegador', providerKind_custom: 'API personalizada',
    modelErr_key_required: 'Introduce una clave de API para este proveedor.', modelErr_invalid_url: 'Usa una URL HTTPS pública o una dirección local válida.',
    modelErr_unauthorized: 'El proveedor rechazó la clave o los permisos.', modelErr_not_found: 'No se encontró el modelo o la dirección de la API.',
    modelErr_rate_limit: 'El proveedor alcanzó su límite. Inténtalo de nuevo más tarde.', modelErr_unavailable: 'No se pudo conectar con el proveedor.',
    modelErr_empty: 'El modelo no devolvió ninguna respuesta.', modelErr_not_connected: 'Esta conexión ya no existe.', modelErr_save_failed: 'No se pudo guardar la conexión.',
    modelErr_local_unavailable: 'No se pudo acceder al servicio local. Comprueba que esté activo y permita este origen.', modelErr_transformers_failed: 'No se pudo cargar o ejecutar este modelo Transformers.',
    modelErr_browser_required: 'Este modelo debe ejecutarse desde el navegador.',
    login: 'Inicia sesión', signupTitle: 'Crea tu cuenta', name: 'Nombre', email: 'Correo electrónico', password: 'Contraseña', busy: 'Un momento…',
    signupBtn: 'Registrarme', loginBtn: 'Entrar', haveAcc: '¿Ya tienes cuenta?', noAcc: '¿No tienes cuenta?', signupLink: 'Regístrate',
    created: 'Cuenta creada. Revisa tu correo para confirmarla.',
    e_invalid: 'Correo o contraseña incorrectos', e_exists: 'Ese correo ya está registrado',
    e_min: 'La contraseña debe tener al menos 6 caracteres', e_confirm: 'Confirma tu correo antes de entrar',
    resetTitle: 'Restablece tu contraseña', sendReset: 'Enviar enlace', forgotPassword: '¿Olvidaste tu contraseña?', backToLogin: 'Volver a iniciar sesión',
    resetSent: 'Si existe una cuenta para ese correo, te enviamos un enlace para restablecerla.',
    newPasswordTitle: 'Elige una nueva contraseña', newPassword: 'Nueva contraseña', confirmPassword: 'Confirmar contraseña', updatePassword: 'Actualizar contraseña',
    passwordUpdated: 'Contraseña actualizada', passwordUpdatedInfo: 'Ya puedes entrar con tu nueva contraseña.', passwordMismatch: 'Las contraseñas no coinciden',
    invalidRecovery: 'El enlace no es válido o ha caducado. Solicita uno nuevo.', recoveryHelp: 'Abre el enlace que te enviamos por correo para elegir una nueva contraseña.',
    m_files_t: 'Añadir imágenes y archivos', m_files_d: 'Sube fotos, PDF y documentos desde tu ordenador',
    m_cloud_t: 'Añadir archivos desde la nube', m_cloud_d: 'Conecta Google Drive, Dropbox u OneDrive para adjuntar archivos',
    m_plugin_t: 'Usar un plugin', m_plugin_d: 'Conecta tus apps y herramientas para que trabajen contigo',
    m_project_t: 'Trabajar en un proyecto', m_project_d: 'Abre un proyecto para usar sus archivos e instrucciones',
    m_research_t: 'Investigación profunda', m_research_d: 'Analiza decenas de fuentes y obtén un informe detallado',
    m_council_t: 'Model Council', m_council_d: 'Consulta a varios modelos a la vez y compara sus respuestas',
    m_resumes_t: 'Control Resumes', m_resumes_d: 'Gestiona y reanuda tus tareas en curso',
    m_labs_t: 'Laboratorios', m_labs_d: 'Crea proyectos, apps y páginas a partir de una idea',
    m_connectors_t: 'Conectores', m_connectors_d: 'Vincula tus cuentas para buscar en tus propios datos',
  },
  en: {
    title: 'What do you want to know?', ask: 'Ask anything…', followup: 'Ask a follow-up', askAria: 'Question',
    add: 'Add', search: 'Search', computer: 'Computer', model: 'Model', dictate: 'Dictate', send: 'Send', inPro: 'Included in Pro',
    newChat: 'New chat', find: 'Search', loading: 'Loading…', chats: 'Chats', searchChats: 'Search chats', hideSide: 'Hide sidebar', showSide: 'Show sidebar',
    searchPh: 'Search…', noChats: 'No recent chats', noResults: 'No results', del: 'Delete', thinking: 'Thinking…',
    done: 'Completed', copy: 'Copy', readAloud: 'Read aloud', regen: 'Regenerate', like: 'Like', dislike: 'Dislike', branch: 'Branch', more: 'More', sources: '10 sources',
    upgradeBtn: 'Upgrade', allSettings: 'All settings', upgradePlan: 'Upgrade plan', incognito: 'Incognito', appearance: 'Appearance',
    language: 'Language', help: 'Help', installApps: 'Install apps', logout: 'Log out', system: 'System', light: 'Light', dark: 'Dark',
    default: 'Default', back: 'Back',
    planFree: 'Free plan', planUpgrade: 'Upgrade plan',
    modelsTitle: 'Models and providers', modelsDescription: 'Connect your services or run models on this device.', close: 'Close',
    yourModels: 'Your models', availableProviders: 'Add a provider', defaultModel: 'Built-in replies', connectProvider: 'Connect a provider',
    noModels: 'You have not connected a model yet.', connectionName: 'Display name', modelId: 'Model ID', apiUrl: 'API URL', apiKey: 'API key',
    required: 'Required', optional: 'Optional', apiKeyKeep: 'Leave empty to keep the saved key', testConnection: 'Test connection', testing: 'Testing…',
    saveConnection: 'Save connection', editConnection: 'Edit connection', deleteConnectionConfirm: 'Delete this connection? The saved key will also be deleted.', testOk: 'Connection successful.',
    encryptedKeyNote: 'Your key is encrypted before it is saved and never returned to the browser.', localNote: 'Connects from this browser. The service must be running and allow local requests.',
    customNote: 'For any API compatible with OpenAI Chat Completions. Localhost addresses are opened from this browser.',
    transformersNote: 'The model downloads and runs in this browser. The first load can take a while and use significant storage.',
    providerKind_cloud: 'Cloud provider', providerKind_local: 'Local model', providerKind_browser: 'In your browser', providerKind_custom: 'Custom API',
    modelErr_key_required: 'Enter an API key for this provider.', modelErr_invalid_url: 'Use a public HTTPS URL or a valid local address.',
    modelErr_unauthorized: 'The provider rejected the key or permissions.', modelErr_not_found: 'The model or API address was not found.',
    modelErr_rate_limit: 'The provider reached its limit. Try again later.', modelErr_unavailable: 'Could not connect to the provider.',
    modelErr_empty: 'The model returned no response.', modelErr_not_connected: 'This connection no longer exists.', modelErr_save_failed: 'Could not save the connection.',
    modelErr_local_unavailable: 'Could not reach the local service. Check that it is running and allows this origin.', modelErr_transformers_failed: 'Could not load or run this Transformers model.',
    modelErr_browser_required: 'This model must run in the browser.',
    login: 'Log in', signupTitle: 'Create your account', name: 'Name', email: 'Email', password: 'Password', busy: 'One moment…',
    signupBtn: 'Sign up', loginBtn: 'Log in', haveAcc: 'Already have an account?', noAcc: "Don't have an account?", signupLink: 'Sign up',
    created: 'Account created. Check your email to confirm it.',
    e_invalid: 'Incorrect email or password', e_exists: 'That email is already registered',
    e_min: 'Password must be at least 6 characters', e_confirm: 'Confirm your email before logging in',
    resetTitle: 'Reset your password', sendReset: 'Send reset link', forgotPassword: 'Forgot your password?', backToLogin: 'Back to log in',
    resetSent: 'If an account exists for that email, we sent you a link to reset your password.',
    newPasswordTitle: 'Choose a new password', newPassword: 'New password', confirmPassword: 'Confirm password', updatePassword: 'Update password',
    passwordUpdated: 'Password updated', passwordUpdatedInfo: 'You can now log in with your new password.', passwordMismatch: 'Passwords do not match',
    invalidRecovery: 'This link is invalid or has expired. Please request a new one.', recoveryHelp: 'Open the link we emailed you to choose a new password.',
    m_files_t: 'Add images and files', m_files_d: 'Upload photos, PDFs and documents from your computer',
    m_cloud_t: 'Add files from the cloud', m_cloud_d: 'Connect Google Drive, Dropbox or OneDrive to attach files',
    m_plugin_t: 'Use a plugin', m_plugin_d: 'Connect your apps and tools so they work with you',
    m_project_t: 'Work in a project', m_project_d: 'Open a project to use its files and instructions',
    m_research_t: 'Deep research', m_research_d: 'Analyze dozens of sources and get a detailed report',
    m_council_t: 'Model Council', m_council_d: 'Ask several models at once and compare their answers',
    m_resumes_t: 'Control Resumes', m_resumes_d: 'Manage and resume your ongoing tasks',
    m_labs_t: 'Labs', m_labs_d: 'Build projects, apps and pages from an idea',
    m_connectors_t: 'Connectors', m_connectors_d: 'Link your accounts to search your own data',
  },
  pt: {
    title: 'O que você quer saber?', ask: 'Pergunte qualquer coisa…', followup: 'Pedir acompanhamento', askAria: 'Pergunta',
    add: 'Adicionar', search: 'Busca', computer: 'Computer', model: 'Modelo', dictate: 'Ditar', send: 'Enviar', inPro: 'Incluído no Pro',
    newChat: 'Novo chat', find: 'Buscar', loading: 'Carregando…', chats: 'Chats', searchChats: 'Buscar chats', hideSide: 'Ocultar barra lateral', showSide: 'Mostrar barra lateral',
    searchPh: 'Buscar…', noChats: 'Nenhum chat recente', noResults: 'Sem resultados', del: 'Excluir', thinking: 'Pensando…',
    done: 'Concluído', copy: 'Copiar', readAloud: 'Ler em voz alta', regen: 'Regenerar', like: 'Gostei', dislike: 'Não gostei', branch: 'Ramificar', more: 'Mais', sources: '10 fontes',
    upgradeBtn: 'Melhorar', allSettings: 'Todas as configurações', upgradePlan: 'Atualizar plano', incognito: 'Anônimo', appearance: 'Aparência',
    language: 'Idioma', help: 'Ajuda', installApps: 'Instalar apps', logout: 'Sair', system: 'Sistema', light: 'Claro', dark: 'Escuro',
    default: 'Padrão', back: 'Voltar',
    planFree: 'Plano Free', planUpgrade: 'Melhorar plano',
    modelsTitle: 'Modelos e provedores', modelsDescription: 'Conecte seus serviços ou execute modelos neste dispositivo.', close: 'Fechar',
    yourModels: 'Seus modelos', availableProviders: 'Adicionar provedor', defaultModel: 'Respostas integradas', connectProvider: 'Conectar provedor',
    noModels: 'Você ainda não conectou nenhum modelo.', connectionName: 'Nome visível', modelId: 'ID do modelo', apiUrl: 'URL da API', apiKey: 'Chave de API',
    required: 'Obrigatório', optional: 'Opcional', apiKeyKeep: 'Deixe vazio para manter a chave salva', testConnection: 'Testar conexão', testing: 'Testando…',
    saveConnection: 'Salvar conexão', editConnection: 'Editar conexão', deleteConnectionConfirm: 'Excluir esta conexão? A chave salva também será excluída.', testOk: 'Conexão bem-sucedida.',
    encryptedKeyNote: 'Sua chave é criptografada antes de ser salva e nunca volta ao navegador.', localNote: 'Conecta a partir deste navegador. O serviço deve estar ativo e permitir solicitações locais.',
    customNote: 'Para qualquer API compatível com OpenAI Chat Completions. Endereços localhost são abertos neste navegador.',
    transformersNote: 'O modelo é baixado e executado neste navegador. A primeira carga pode demorar e ocupar bastante espaço.',
    providerKind_cloud: 'Provedor na nuvem', providerKind_local: 'Modelo local', providerKind_browser: 'No seu navegador', providerKind_custom: 'API personalizada',
    modelErr_key_required: 'Digite uma chave de API para este provedor.', modelErr_invalid_url: 'Use uma URL HTTPS pública ou um endereço local válido.',
    modelErr_unauthorized: 'O provedor rejeitou a chave ou as permissões.', modelErr_not_found: 'O modelo ou endereço da API não foi encontrado.',
    modelErr_rate_limit: 'O provedor atingiu seu limite. Tente novamente mais tarde.', modelErr_unavailable: 'Não foi possível conectar ao provedor.',
    modelErr_empty: 'O modelo não retornou nenhuma resposta.', modelErr_not_connected: 'Esta conexão não existe mais.', modelErr_save_failed: 'Não foi possível salvar a conexão.',
    modelErr_local_unavailable: 'Não foi possível acessar o serviço local. Verifique se está ativo e permite esta origem.', modelErr_transformers_failed: 'Não foi possível carregar ou executar este modelo Transformers.',
    modelErr_browser_required: 'Este modelo deve ser executado no navegador.',
    login: 'Faça login', signupTitle: 'Crie sua conta', name: 'Nome', email: 'E-mail', password: 'Senha', busy: 'Um momento…',
    signupBtn: 'Cadastrar', loginBtn: 'Entrar', haveAcc: 'Já tem uma conta?', noAcc: 'Não tem uma conta?', signupLink: 'Cadastre-se',
    created: 'Conta criada. Verifique seu e-mail para confirmá-la.',
    e_invalid: 'E-mail ou senha incorretos', e_exists: 'Este e-mail já está cadastrado',
    e_min: 'A senha deve ter pelo menos 6 caracteres', e_confirm: 'Confirme seu e-mail antes de entrar',
    resetTitle: 'Redefina sua senha', sendReset: 'Enviar link', forgotPassword: 'Esqueceu sua senha?', backToLogin: 'Voltar ao login',
    resetSent: 'Se houver uma conta para esse e-mail, enviamos um link para redefinir sua senha.',
    newPasswordTitle: 'Escolha uma nova senha', newPassword: 'Nova senha', confirmPassword: 'Confirmar senha', updatePassword: 'Atualizar senha',
    passwordUpdated: 'Senha atualizada', passwordUpdatedInfo: 'Agora você pode entrar com sua nova senha.', passwordMismatch: 'As senhas não coincidem',
    invalidRecovery: 'Este link é inválido ou expirou. Solicite um novo.', recoveryHelp: 'Abra o link que enviamos por e-mail para escolher uma nova senha.',
    m_files_t: 'Adicionar imagens e arquivos', m_files_d: 'Envie fotos, PDFs e documentos do seu computador',
    m_cloud_t: 'Adicionar arquivos da nuvem', m_cloud_d: 'Conecte Google Drive, Dropbox ou OneDrive para anexar arquivos',
    m_plugin_t: 'Usar um plugin', m_plugin_d: 'Conecte seus apps e ferramentas para trabalharem com você',
    m_project_t: 'Trabalhar em um projeto', m_project_d: 'Abra um projeto para usar seus arquivos e instruções',
    m_research_t: 'Pesquisa aprofundada', m_research_d: 'Analise dezenas de fontes e receba um relatório detalhado',
    m_council_t: 'Model Council', m_council_d: 'Consulte vários modelos ao mesmo tempo e compare as respostas',
    m_resumes_t: 'Control Resumes', m_resumes_d: 'Gerencie e retome suas tarefas em andamento',
    m_labs_t: 'Laboratórios', m_labs_d: 'Crie projetos, apps e páginas a partir de uma ideia',
    m_connectors_t: 'Conectores', m_connectors_d: 'Vincule suas contas para pesquisar seus próprios dados',
  },
  fr: {
    title: 'Que voulez-vous savoir ?', ask: 'Posez-moi une question…', followup: 'Poser une question de suivi', askAria: 'Question',
    add: 'Ajouter', search: 'Recherche', computer: 'Computer', model: 'Modèle', dictate: 'Dicter', send: 'Envoyer', inPro: 'Inclus dans Pro',
    newChat: 'Nouveau chat', find: 'Rechercher', loading: 'Chargement…', chats: 'Chats', searchChats: 'Rechercher des chats', hideSide: 'Masquer la barre latérale', showSide: 'Afficher la barre latérale',
    searchPh: 'Rechercher…', noChats: 'Aucun chat récent', noResults: 'Aucun résultat', del: 'Supprimer', thinking: 'Réflexion…',
    done: 'Terminé', copy: 'Copier', readAloud: 'Lire à voix haute', regen: 'Régénérer', like: "J'aime", dislike: "Je n'aime pas", branch: 'Dupliquer', more: 'Plus', sources: '10 sources',
    upgradeBtn: 'Améliorer', allSettings: 'Tous les paramètres', upgradePlan: 'Mettre à niveau', incognito: 'Navigation privée', appearance: 'Apparence',
    language: 'Langue', help: 'Aide', installApps: 'Installer les apps', logout: 'Se déconnecter', system: 'Système', light: 'Clair', dark: 'Sombre',
    default: 'Par défaut', back: 'Retour',
    planFree: 'Forfait Free', planUpgrade: 'Améliorer le forfait',
    modelsTitle: 'Modèles et fournisseurs', modelsDescription: 'Connectez vos services ou exécutez des modèles sur cet appareil.', close: 'Fermer',
    yourModels: 'Vos modèles', availableProviders: 'Ajouter un fournisseur', defaultModel: 'Réponses intégrées', connectProvider: 'Connecter un fournisseur',
    noModels: 'Vous n’avez encore connecté aucun modèle.', connectionName: 'Nom affiché', modelId: 'ID du modèle', apiUrl: 'URL de l’API', apiKey: 'Clé API',
    required: 'Obligatoire', optional: 'Facultatif', apiKeyKeep: 'Laissez vide pour conserver la clé enregistrée', testConnection: 'Tester la connexion', testing: 'Test…',
    saveConnection: 'Enregistrer la connexion', editConnection: 'Modifier la connexion', deleteConnectionConfirm: 'Supprimer cette connexion ? La clé enregistrée sera aussi supprimée.', testOk: 'Connexion réussie.',
    encryptedKeyNote: 'Votre clé est chiffrée avant d’être enregistrée et n’est jamais renvoyée au navigateur.', localNote: 'La connexion part de ce navigateur. Le service doit être actif et autoriser les requêtes locales.',
    customNote: 'Pour toute API compatible avec OpenAI Chat Completions. Les adresses localhost sont ouvertes depuis ce navigateur.',
    transformersNote: 'Le modèle est téléchargé et exécuté dans ce navigateur. Le premier chargement peut être long et occuper beaucoup d’espace.',
    providerKind_cloud: 'Fournisseur cloud', providerKind_local: 'Modèle local', providerKind_browser: 'Dans votre navigateur', providerKind_custom: 'API personnalisée',
    modelErr_key_required: 'Saisissez une clé API pour ce fournisseur.', modelErr_invalid_url: 'Utilisez une URL HTTPS publique ou une adresse locale valide.',
    modelErr_unauthorized: 'Le fournisseur a refusé la clé ou les autorisations.', modelErr_not_found: 'Modèle ou adresse API introuvable.',
    modelErr_rate_limit: 'Le fournisseur a atteint sa limite. Réessayez plus tard.', modelErr_unavailable: 'Impossible de contacter le fournisseur.',
    modelErr_empty: 'Le modèle n’a renvoyé aucune réponse.', modelErr_not_connected: 'Cette connexion n’existe plus.', modelErr_save_failed: 'Impossible d’enregistrer la connexion.',
    modelErr_local_unavailable: 'Service local inaccessible. Vérifiez qu’il est actif et autorise cette origine.', modelErr_transformers_failed: 'Impossible de charger ou d’exécuter ce modèle Transformers.',
    modelErr_browser_required: 'Ce modèle doit s’exécuter dans le navigateur.',
    login: 'Connectez-vous', signupTitle: 'Créez votre compte', name: 'Nom', email: 'E-mail', password: 'Mot de passe', busy: 'Un instant…',
    signupBtn: "S'inscrire", loginBtn: 'Se connecter', haveAcc: 'Déjà un compte ?', noAcc: 'Pas de compte ?', signupLink: 'Inscrivez-vous',
    created: 'Compte créé. Vérifiez votre e-mail pour le confirmer.',
    e_invalid: 'E-mail ou mot de passe incorrect', e_exists: 'Cet e-mail est déjà enregistré',
    e_min: 'Le mot de passe doit contenir au moins 6 caractères', e_confirm: 'Confirmez votre e-mail avant de vous connecter',
    resetTitle: 'Réinitialisez votre mot de passe', sendReset: 'Envoyer le lien', forgotPassword: 'Mot de passe oublié ?', backToLogin: 'Retour à la connexion',
    resetSent: 'Si un compte existe pour cet e-mail, nous vous avons envoyé un lien de réinitialisation.',
    newPasswordTitle: 'Choisissez un nouveau mot de passe', newPassword: 'Nouveau mot de passe', confirmPassword: 'Confirmer le mot de passe', updatePassword: 'Mettre à jour le mot de passe',
    passwordUpdated: 'Mot de passe mis à jour', passwordUpdatedInfo: 'Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.', passwordMismatch: 'Les mots de passe ne correspondent pas',
    invalidRecovery: 'Ce lien est invalide ou a expiré. Veuillez en demander un nouveau.', recoveryHelp: 'Ouvrez le lien reçu par e-mail pour choisir un nouveau mot de passe.',
    m_files_t: 'Ajouter des images et fichiers', m_files_d: 'Importez des photos, PDF et documents depuis votre ordinateur',
    m_cloud_t: 'Ajouter des fichiers du cloud', m_cloud_d: 'Connectez Google Drive, Dropbox ou OneDrive pour joindre des fichiers',
    m_plugin_t: 'Utiliser un plugin', m_plugin_d: 'Connectez vos apps et outils pour qu’ils travaillent avec vous',
    m_project_t: 'Travailler dans un projet', m_project_d: 'Ouvrez un projet pour utiliser ses fichiers et instructions',
    m_research_t: 'Recherche approfondie', m_research_d: 'Analysez des dizaines de sources et obtenez un rapport détaillé',
    m_council_t: 'Model Council', m_council_d: 'Interrogez plusieurs modèles à la fois et comparez leurs réponses',
    m_resumes_t: 'Control Resumes', m_resumes_d: 'Gérez et reprenez vos tâches en cours',
    m_labs_t: 'Laboratoires', m_labs_d: 'Créez des projets, apps et pages à partir d’une idée',
    m_connectors_t: 'Connecteurs', m_connectors_d: 'Liez vos comptes pour chercher dans vos propres données',
  },
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be unavailable in private browsing.
  }
}
const isLanguage = (value: string | null): value is Language =>
  value !== null && Object.hasOwn(LANGS, value)
const isTheme = (value: string | null): value is Theme =>
  THEMES.includes(value as Theme)

type PrefsValue = {
  t: (key: string) => string
  lang: Language
  langSetting: LangSetting
  setLang: (value: LangSetting) => void
  theme: Theme
  setTheme: (value: Theme) => void
  resolvedTheme: Exclude<Theme, 'system'>
}

const Ctx = createContext<PrefsValue | null>(null)
export const usePrefs = () => {
  const value = useContext(Ctx)
  if (!value) throw new Error('usePrefs must be used inside PrefsProvider')
  return value
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system')
  const [langSetting, setLangState] = useState<LangSetting>('auto')
  const [detectedLang, setDetectedLang] = useState<Language>('es')
  const [sysDark, setSysDark] = useState(false)

  useEffect(() => {
    const storedTheme = read('theme')
    const storedLang = read('lang')
    if (isTheme(storedTheme)) setThemeState(storedTheme)
    if (isLanguage(storedLang)) setLangState(storedLang)
    const browserLang = (navigator.language || 'es').slice(0, 2).toLowerCase()
    setDetectedLang(isLanguage(browserLang) ? browserLang : 'es')

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setSysDark(mq.matches)
    const onChange = (event: MediaQueryListEvent) => setSysDark(event.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', theme)
    root.classList.toggle('dark', theme === 'dark' || (theme === 'system' && sysDark))
  }, [theme, sysDark])

  const lang = langSetting === 'auto' ? detectedLang : langSetting
  const t = useCallback((key: string) => S[lang][key] ?? S.es[key] ?? key, [lang])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setTheme = (value: Theme) => {
    setThemeState(value)
    write('theme', value)
  }
  const setLang = (value: LangSetting) => {
    setLangState(value)
    write('lang', value)
  }
  const resolvedTheme = theme === 'system' ? (sysDark ? 'dark' : 'light') : theme

  const value = useMemo(
    () => ({ t, lang, langSetting, setLang, theme, setTheme, resolvedTheme }),
    // The setters only change when their corresponding preference changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, lang, langSetting, theme, resolvedTheme],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
