import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export const articleApi = createApi({
    reducerPath: 'articleApi',
    baseQuery: fetchBaseQuery({
        baseUrl: '/api/',
    }),
    endpoints: (builder) => ({
        getSummary: builder.query({
            query: ({ articleUrl, document }) => ({
                url: document ? 'summarize-document' : 'summarize',
                method: 'POST',
                body: document || { articleUrl },
            }),
            transformResponse: (response) => ({
                ...response,
                summary: response?.summary ?? '',
            }),
        }),
    }),
})

export const { useLazyGetSummaryQuery } = articleApi
