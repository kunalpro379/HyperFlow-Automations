package com.idolize.authserver.repository;

import com.idolize.authserver.model.UserSurvey;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserSurveyRepository extends JpaRepository<UserSurvey, Long> {
    Optional<UserSurvey> findFirstByUserIdOrderByCreatedAtDesc(String userId);
    List<UserSurvey> findByUserId(String userId);
    boolean existsByUserId(String userId);
}
