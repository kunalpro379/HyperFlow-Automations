package com.idolize.authserver.repository;

import com.idolize.authserver.model.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface AppUserRepository extends JpaRepository<AppUser, String> {

    Optional<AppUser> findByEmail(String email);

    boolean existsByEmail(String email);

    // Find users whose trial has ended but is still marked active (for batch cleanup)
    List<AppUser> findByTrialActiveTrueAndTrialEndsAtBefore(Instant now);
}
