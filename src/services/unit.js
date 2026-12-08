import { authenticatedFetch } from './authenticatedFetch';
const apiUrl = import.meta.env.VITE_API_URL;

export async function createUnit(payload){
    const response = await authenticatedFetch(`${apiUrl}/units`,{
        method: 'POST',
        headers: {'Content-Type': "application/json"},
        body: JSON.stringify(payload),
    })

    const data = await response.json();

    if(!response.ok){
        throw new Error(data.message || "Erro ao criar unidade");
    }

    return data;
}