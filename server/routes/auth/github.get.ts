export default defineOAuthGitHubEventHandler({
  async onSuccess(event, { user }) {
    const config = useRuntimeConfig()
    // Somebody else signed in. The login page says so. An error page would look like a broken site.
    if (user.login !== config.adminGithubLogin) return sendRedirect(event, '/admin/login?error=account')
    await setUserSession(event, {
      user: {
        login: user.login,
        name: user.name,
        avatar: user.avatar_url,
      },
    })
    return sendRedirect(event, '/admin')
  },
  onError(event) {
    console.error('GitHub sign-in did not complete')
    return sendRedirect(event, '/admin/login?error=1')
  },
})
