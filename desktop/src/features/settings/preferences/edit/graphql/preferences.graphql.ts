import { gql } from "@apollo/client/core";

export const GET_PREFERENCES_QUERY = gql`
  query GetPreferences {
    preferences {
      language
      theme
      fontSize
      notifications
    }
  }
`;

export const UPDATE_PREFERENCES_MUTATION = gql`
  mutation UpdatePreferences($input: UpdatePreferencesInput!) {
    updatePreferences(input: $input) {
      language
      theme
      fontSize
      notifications
    }
  }
`;
