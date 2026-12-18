'use client';

import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

/**
 * Context pour la gestion des inscriptions aux événements
 * @type {React.Context}
 */
export const InscriptionsContext = createContext();

/**
 * Provider pour le context des inscriptions
 * Gère le state global des inscriptions et les opérations CRUD
 * @param {Object} props - Props du composant
 * @param {React.ReactNode} props.children - Composants enfants
 * @returns {JSX.Element} Provider avec les inscriptions
 */
export const InscriptionsProvider = ({ children }) => {
    // Liste des inscriptions
    const [inscriptions, setInscriptions] = useState([]);
    // État de chargement
    const [isLoading, setIsLoading] = useState(true);
    // Erreur éventuelle
    const [error, setError] = useState(null);

    const { inscriptionsByUser, inscriptionsByEvent } = useMemo(() => {
        const byUser = {};
        const byEvent = {};
        for (const item of inscriptions) {
            (byUser[String(item.user)] ??= []).push(item);
            (byEvent[String(item.event)] ??= []).push(item);
        }
        return { inscriptionsByUser: byUser, inscriptionsByEvent: byEvent };
    }, [inscriptions]);

    // Chargement initial des inscriptions
    useEffect(() => {
        (async () => {
            try {
                setIsLoading(true);
                setError(null);
                const response = await fetch('/api/inscriptions');

                if (!response.ok) {
                    throw new Error("Ошибка загрузки регистраций.");
                }

                const data = await response.json();
                setInscriptions(data);
            } catch (err) {
                setError(err);
                console.error("Ошибка при получении регистраций:", err);
            } finally {
                setIsLoading(false);
            }
        })();
    }, []);

    /**
     * Ajoute une nouvelle inscription
     * @param {Object} inscription - Données de l'inscription
     * @param {string} inscription.user - ID de l'utilisateur
     * @param {string} inscription.event - ID de l'événement
     * @returns {Promise<Object>} L'inscription créée avec son ID
     * @throws {Error} Erreur si la création échoue
     */
    const addInscription = useCallback(async (inscription) => {
        const response = await fetch('/api/inscriptions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(inscription),
        });

        if (!response.ok) {
            throw new Error((await response.json()).message || 'Ошибка создания регистрации');
        }

        const data = await response.json();
        setInscriptions(prevInscriptions => [...prevInscriptions, data]);
        return data;
    }, []);

    /**
     * Supprime une inscription par son ID
     * @param {string} id - ID de l'inscription à supprimer
     * @returns {Promise<Object>} Réponse de l'API
     * @throws {Error} Erreur si la suppression échoue
     */
    const removeInscription = useCallback(async (id) => {
        const response = await fetch(`/api/inscriptions/${id}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            throw new Error((await response.json()).message || 'Ошибка удаления регистрации');
        }

        const data = await response.json();
        setInscriptions(prevInscriptions => prevInscriptions.filter(inscription => inscription.id !== id));
        return data;
    }, []);

    /**
     * Récupère toutes les inscriptions d'un utilisateur (O(1) avec index)
     * @param {string|number} id - ID de l'utilisateur
     * @returns {Array<Object>} Liste des inscriptions de l'utilisateur
     */
    const getInscriptionByUser = useCallback((id) => {
        return inscriptionsByUser[String(id)] || [];
    }, [inscriptionsByUser]);

    /**
     * Récupère toutes les inscriptions d'un événement (O(1) avec index)
     * @param {string|number} id - ID de l'événement
     * @returns {Array<Object>} Liste des inscriptions à l'événement
     */
    const getInscriptionByEvent = useCallback((id) => {
        return inscriptionsByEvent[String(id)] || [];
    }, [inscriptionsByEvent]);

    // Valeur exposée par le context
    return (
        <InscriptionsContext.Provider value={{
            inscriptions,
            isLoading,
            error,
            addInscription,
            removeInscription,
            getInscriptionByUser,
            getInscriptionByEvent,
        }}>
            {children}
        </InscriptionsContext.Provider>
    );
};
