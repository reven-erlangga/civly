import { gql } from "@apollo/client/core";

export const CHAT_MUTATION = gql`
  mutation Chat($message: String!, $model: String) {
    chat(message: $message, model: $model) {
      response
      model
    }
  }
`;

export const GET_CHAT_HISTORY_QUERY = gql`
  query GetChatHistory {
    chatHistory {
      id
      role
      content
      timestamp
      model
    }
  }
`;
