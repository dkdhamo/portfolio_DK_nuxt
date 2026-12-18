declare module '#auth-utils' {
  interface User {
    login: string
    name?: string | null
    avatar?: string
  }
}

export {}
