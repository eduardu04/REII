// Aspeto e textos (pt-PT) do <SignIn>/<SignUp> do Clerk. Sem @clerk/localizations: só as frases que se veem.

export const aspetoClerk = {
  variables: {
    colorPrimary: "#0f4c45",
    colorText: "#0f1a18",
    colorTextSecondary: "#56615e",
    colorBackground: "#ffffff",
    borderRadius: "0.75rem",
    fontFamily: "var(--font-manrope), system-ui, sans-serif",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-[0_30px_60px_-30px_rgb(15_26_24/0.25)] rounded-2xl border border-[#e6e6e1]",
    card: "shadow-none border-0 px-8 py-9",
    headerTitle: "text-[1.4rem] font-bold tracking-[-0.02em] text-[#0f1a18]",
    headerSubtitle: "text-[0.92rem] text-[#56615e]",
    formFieldInput: "h-11 rounded-lg border-[#e6e6e1] focus:border-[#0f4c45] focus:ring-2 focus:ring-[#0f4c45]/15",
    formButtonPrimary: "h-11 rounded-lg bg-[#0f4c45] text-[0.95rem] font-semibold normal-case shadow-none hover:bg-[#0a3632]",
    socialButtonsBlockButton: "h-11 rounded-lg border-[#e6e6e1] hover:bg-[#f5f5f3]",
    footerActionLink: "font-semibold text-[#0f4c45] hover:text-[#0a3632]",
  },
};

export const localizacaoClerk = {
  locale: "pt-PT",
  formButtonPrimary: "Continuar",
  formFieldLabel__emailAddress: "Email",
  formFieldLabel__password: "Palavra-passe",
  formFieldLabel__confirmPassword: "Confirmar palavra-passe",
  formFieldInputPlaceholder__emailAddress: "O seu email",
  formFieldInputPlaceholder__password: "A sua palavra-passe",
  dividerText: "ou",
  footerActionLink__useAnotherMethod: "Usar outro método",
  signIn: {
    start: {
      title: "Entrar no REII",
      subtitle: "Bem-vindo de volta! Entre para continuar.",
      actionText: "Ainda não tem conta?",
      actionLink: "Registar",
    },
  },
  signUp: {
    start: {
      title: "Criar conta no REII",
      subtitle: "Registe-se para comparar vender e arrendar o seu imóvel.",
      actionText: "Já tem conta?",
      actionLink: "Entrar",
    },
  },
};
