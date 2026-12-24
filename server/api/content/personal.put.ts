import { profileProblems } from '../../../shared/publishing'
import { validIntroPatch } from '../../../shared/intro'
import { resumeUrl } from '../../../shared/resume'
import { useDb } from '../../database/client'
import { personalInfo } from '../../database/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody(event)

  const problems = profileProblems(body)
  if (!problems.length && !validIntroPatch(body)) problems.push('Role: enter 1 to 100 characters. Focus: use up to 280 characters.')
  if (problems.length) throw createError({ statusCode: 400, statusMessage: 'Check the profile', data: { problems } })
  const db = useDb()

  const patch = {
    firstName: body.firstName,
    lastName: body.lastName,
    title: body.title,
    bio: body.bio,
    currentRole: body.currentRole,
    focus: body.focus,
    city: body.city,
    phone: body.phone,
    email: body.email,
    cvUrl: body.cvUrl === undefined ? undefined : resumeUrl(body.cvUrl),
    profileImageUrl: body.profileImageUrl,
    contactEmail: body.contactEmail,
    linkedinUrl: body.linkedinUrl,
    githubUrl: body.githubUrl,
  }
  if (Object.values(patch).some(value => value !== undefined)) {
    await db.update(personalInfo).set(patch).where(eq(personalInfo.id, 1))
  }

  return { success: true }
})
