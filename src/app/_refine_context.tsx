"use client";

import React from "react";
import { Refine } from "@refinedev/core";
import { RefineKbar, RefineKbarProvider } from "@refinedev/kbar";

import routerProvider from "@refinedev/nextjs-router";

import { authProviderClient } from "@providers/auth-provider/auth-provider.client";
import { dataProvider } from "@providers/data-provider";
import { i18nProvider } from "@providers/i18n-provider";
import { useNotificationProvider } from "@/components/refine-ui/notification/use-notification-provider";
import { Toaster } from "@/components/refine-ui/notification/toaster";
import { ThemeProvider } from "@/components/refine-ui/theme/theme-provider";

type RefineContextProps = {
  children: React.ReactNode;
};

export const RefineContext = ({ children }: RefineContextProps) => {
  const notificationProvider = useNotificationProvider();

  return (
    <RefineKbarProvider>
      <ThemeProvider>
        <Refine
          authProvider={authProviderClient}
          dataProvider={dataProvider}
          i18nProvider={i18nProvider}
          notificationProvider={notificationProvider}
          routerProvider={routerProvider}
          resources={[
            {
              name: "questions",
              list: "/admin/questions",
              create: "/admin/questions/create",
              edit: "/admin/questions/edit/:id",
              meta: { label: "Questions", canDelete: false },
            },
            {
              name: "films",
              list: "/admin/films",
              create: "/admin/films/create",
              edit: "/admin/films/edit/:id",
              meta: { label: "Films", canDelete: true },
            },
            {
              // No routes: tags are edited from the film edit page.
              name: "film_answers",
              meta: { label: "Étiquettes" },
            },
            {
              // No routes: answers are edited inside the question edit page,
              // so they don't appear in the sidebar.
              name: "answers",
              meta: { label: "Réponses" },
            },
          ]}
          options={{
            syncWithLocation: true,
            warnWhenUnsavedChanges: true,
            // text accepts JSX: spans only, since it is rendered inside an <h2>
            title: {
              icon: (
                <span className="text-2xl leading-none" aria-hidden>
                  🎬
                </span>
              ),
              text: (
                <span className="flex flex-col leading-tight">
                  <span>
                    Find My Movie - By{" "}
                    <a
                      target="_blank"
                      className="link text-yellow-600 underline"
                      href="https://sylvainpillet.com/"
                    >
                      Syl Pi
                    </a>
                  </span>
                  <span className="text-muted-foreground text-xs font-normal">
                    Back-office
                  </span>
                </span>
              ),
            },
          }}
        >
          {children}
          <Toaster />
          <RefineKbar />
        </Refine>
      </ThemeProvider>
    </RefineKbarProvider>
  );
};
