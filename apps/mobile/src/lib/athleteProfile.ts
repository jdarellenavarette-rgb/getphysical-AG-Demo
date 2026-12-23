import type { AthleteProfileData } from "../components/profile/AthleteProfileModal";

/**
 * Profile card for a post's author, built only from what the post carries.
 * The profile screen then loads their username, details and posts from the server.
 */
export function athleteProfileFromPost(userId: string, name: string, avatar?: string | null): AthleteProfileData {
  return {
    userId: userId || `u_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    name,
    // Their real username arrives with their profile; never made up from the name.
    username: "",
    avatar: avatar ?? "",
    bio: "",
    specialty: "",
    isVerified: false,
    followersCount: "—",
    workoutsCount: "—",
    photos: [],
  };
}
