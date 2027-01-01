import { defineConfig } from "@playwright/test";

export default defineConfig(
    {
        testDir: './tests',
        fullyParallel:true,
        workers:4,
        reporter: [
            ['list'],
            ['html',{
                outputFolder: 'playwright-report',
                open:'never'
            }]

        ],
        use:{
            baseURL:process.env.BASE_URL || 'https://dummyjson.com',
            trace:'off'

        }

    }
)