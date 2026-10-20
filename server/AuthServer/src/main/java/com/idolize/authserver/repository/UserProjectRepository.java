package com.idolize.authserver.repository;

import com.idolize.authserver.model.UserProject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserProjectRepository extends JpaRepository<UserProject, Long> {
    List<UserProject> findByUserIdOrderByUpdatedAtDesc(String userId);
    Optional<UserProject> findByProjectId(String projectId);
    void deleteByProjectId(String projectId);
}
