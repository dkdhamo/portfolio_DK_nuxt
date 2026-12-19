import { useDb } from '../database/client'
import { publicProjects } from '../database/public-projects'

export default defineEventHandler(() => publicProjects(useDb()))
