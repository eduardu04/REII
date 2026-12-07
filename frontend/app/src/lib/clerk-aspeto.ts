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
    card: "shadow-none border border-[#e6e6e1]",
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
