import { gql } from "@apollo/client/core";

export const UPDATE_THEME_MUTATION = gql`
  mutation UpdateTheme($theme: String!) {
    updateTheme(theme: $theme) {
      theme
    }
  }
`;

export const GET_THEME_QUERY = gql`
  query GetTheme {
    theme {
      mode
    }
  }
`;
