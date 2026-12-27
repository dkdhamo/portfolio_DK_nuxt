import { useDb } from '../database/client'
import { publicProjects } from '../database/public-projects'

export default defineEventHandler(async () => attachPresentation(await publicProjects(useDb(), publicEntries('experience'))))
