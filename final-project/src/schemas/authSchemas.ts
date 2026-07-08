import z from 'zod'

export const registerSchema = z.object({
    email: z.email('Wrong email format'),
    password: z.string().min(4,'Minimum 4 characters').regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[1-9]).+$/,'Password must have an upper letter, lower letters and a number'),
    confirmPassword: z.string(),
    name: z.string().min(2, 'Name must be at least 2 characters').max(100), 
    nickname: z.string().min(2).max(100).optional(),
    role:  z.boolean().optional(),
    agreement: z.boolean().refine(v => v === true, 'You must accept the Privacy Policy')
}).refine(
    data => data.password === data.confirmPassword, {
        message: 'Passwords are unmatch',
        path:['confirmPassword']
    }
).refine(
    (data) => {
        if (data.role) {
            return data.nickname && data.nickname.trim().length > 0
        }
        return true
    },
    {message: 'Nickname is required for artists',
    path: ['nickname']}
)
export type RegisterFormData = z.infer<typeof registerSchema>

export const loginSchema = z.object({
    email: z.email('Wrong email format'),
    password: z.string().min(4,'Minimum 4 characters').regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[1-9]).+$/,'Password must have an upper letter, lower letters and a number'),
})
export type LoginFormData = z.infer<typeof loginSchema>

const types = ['image/jpeg', 'image/png', 'image/jpg'];

export const imageSchema = z.object({
    file: z.instanceof(File).optional()
    .refine(
        (file) => {if(file) { return file.size <= 5 * 1024 * 1024, `Max 5MB`}})
    .refine(
        (file) => {if(file) { return types.includes(file.type),
        'Only .jpg, .png, .jpeg, formats are supported'}}
    ),
    name: z.string().min(2, 'Name must be at least 2 characters').optional()
    
})

export type ImageFormData = z.infer<typeof imageSchema>

export const albumSchema = z.object({
    file: z.instanceof(File)
    .refine(
        (file) => file.size <= 5 * 1024 * 1024, `Max 5MB`)
    .refine(
        (file) => types.includes(file.type),
        'Only .jpg, .png, .jpeg, formats are supported'
    ),
    name: z.string().min(2, 'Name must be at least 2 characters')
})

export type AlbumFormData = z.infer<typeof albumSchema> 

export const addTrackSchema = z.object({
    title: z.string().min(2, 'Title must be at least 2 characters').max(100),
    mp3: z.instanceof(File),
    genre: z.string().min(2, 'Genre must be at least 2 characters').max(100),
    coverUrl: z.instanceof(File),
    features: z.string().regex(/^$|^[a-zA-Z0-9\s\-]+(?:,\s*[a-zA-Z0-9\s\-]+)*$/,'Must be a comma-separated list of words'),
    playlistId: z.string().optional(),
}).refine(
    (data) => {
        if (data.coverUrl.size > 5 * 1024 * 1024) {
            return 'track covers must be less than a 5 MB'
        }
        if (data.mp3.size > 25 * 1024 * 1024) {
            return 'mp3 file must be less than a 25 MB'
        }
        if (data.mp3.type !== 'audio/mpeg' && !data.mp3.name.endsWith('.mp3')) {
            return 'Track must be in .mp3 format'
        }
        if (!types.includes(data.coverUrl.type)) {
            return 'Only .jpg, .png, .jpeg, covers are supported'
        }
        return true
    },
    {path: ['coverUrl','mp3']}
)

export type AddTrackSchemaData = z.infer<typeof addTrackSchema> 