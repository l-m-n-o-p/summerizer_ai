import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export const articleApi = createApi({
    reducerPath: 'articleApi',
    baseQuery: fetchBaseQuery({
        baseUrl: '/api/',
    }),
    endpoints: (builder) => ({
        getSummary: builder.query({
            query: ({ articleUrl }) => ({
                url: 'summarize',
                method: 'POST',
                body: { articleUrl },
            }),
            transformResponse: (response) => ({
                ...response,
                summary: response?.summary ?? '',
            }),
        }),
    }),
})

export const { useLazyGetSummaryQuery } = articleApi
