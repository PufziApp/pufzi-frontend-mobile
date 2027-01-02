export type PetPage = {
  totalCount: number
  items: {
    profileImageUrl: string | null
    images: { url: string }[]
    animalBreedCode: string | null
    animalSpeciesCode: string
    id: string
    name: string
    weightKg: number | null
    birthDate: string | null
  }[]
}
